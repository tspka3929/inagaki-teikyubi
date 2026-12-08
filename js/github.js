// ホームページのリポジトリにPDFを置く（GitHubのAPIを使う）
// 書き込みには「鍵（GitHubのトークン）」が必要。鍵はこの端末のブラウザにだけ保存する。
import { HOMEPAGE } from "./config.js";

const KEY = "inagaki-teikyubi-token";
const API = "https://api.github.com";

export const token = {
  get() { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } },
  set(v) { localStorage.setItem(KEY, v); },
  clear() { localStorage.removeItem(KEY); },
};

function headers(t) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: "Bearer " + t,
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

async function errorText(r) {
  if (r.status === 401) return "鍵が正しくないか、期限が切れています。鍵を登録し直してください。";
  if (r.status === 403 || r.status === 404) return "この鍵には、ホームページ（" + HOMEPAGE.repo + "）に書き込む権限がありません。";
  const j = await r.json().catch(() => ({}));
  return `GitHubでエラーが起きました（${r.status}）${j.message ? "：" + j.message : ""}`;
}

// 鍵を確かめる（ホームページのリポジトリに書き込めるか）
export async function checkToken(t) {
  const r = await fetch(`${API}/repos/${HOMEPAGE.owner}/${HOMEPAGE.repo}`, { headers: headers(t), cache: "no-store" });
  if (!r.ok) throw new Error(await errorText(r));
  const j = await r.json();
  if (!j.permissions || !j.permissions.push) throw new Error("この鍵には、ホームページ（" + HOMEPAGE.repo + "）に書き込む権限がありません。");
  return true;
}

function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const REPO = () => `${API}/repos/${HOMEPAGE.owner}/${HOMEPAGE.repo}`;
// 読むだけなら鍵はなくてもよい（公開リポジトリ）。鍵があれば使う（回数制限がゆるくなる）
function readHeaders(raw) {
  const t = token.get();
  const h = { Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  if (t) h.Authorization = "Bearer " + t;
  return h;
}

// フォルダの中のファイル名の一覧（フォルダがなければ空）
export async function listDir(path) {
  const r = await fetch(`${REPO()}/contents/${path}?ref=${encodeURIComponent(HOMEPAGE.branch)}`, { headers: readHeaders(false), cache: "no-store" });
  if (r.status === 404) return new Set();
  if (!r.ok) throw new Error(`作成済みのお知らせを確かめられませんでした（${r.status}）`);
  const j = await r.json();
  return new Set((Array.isArray(j) ? j : []).map((f) => f.name));
}

// 文字のファイルを読む（なければ null）
export async function readText(path) {
  const r = await fetch(`${REPO()}/contents/${path}?ref=${encodeURIComponent(HOMEPAGE.branch)}`, { headers: readHeaders(true), cache: "no-store" });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`作成済みのお知らせを読めませんでした（${r.status}）`);
  return r.text();
}

// 複数のファイルを、1回の記録（コミット）でまとめて置く（すでにあれば上書き）
// files: [{ path, bytes }]
export async function putFiles(files, message) {
  const t = token.get();
  if (!t) throw new Error("この端末には鍵が登録されていません。");
  const H = { ...headers(t), "Content-Type": "application/json" };
  const call = async (method, url, body) => {
    const r = await fetch(REPO() + url, { method, headers: H, cache: "no-store", body: body && JSON.stringify(body) });
    if (!r.ok) { const e = new Error(await errorText(r)); e.status = r.status; throw e; }
    return r.json();
  };
  // 中身（blob）は先に作っておく
  const blobs = [];
  for (const f of files) blobs.push((await call("POST", "/git/blobs", { content: toBase64(f.bytes), encoding: "base64" })).sha);
  for (let attempt = 0; attempt < 2; attempt++) {
    const ref = await call("GET", `/git/ref/heads/${HOMEPAGE.branch}`);
    const head = ref.object.sha;
    const base = await call("GET", `/git/commits/${head}`);
    const tree = await call("POST", "/git/trees", {
      base_tree: base.tree.sha,
      tree: files.map((f, i) => ({ path: f.path, mode: "100644", type: "blob", sha: blobs[i] })),
    });
    const commit = await call("POST", "/git/commits", { message, tree: tree.sha, parents: [head] });
    try {
      await call("PATCH", `/git/refs/heads/${HOMEPAGE.branch}`, { sha: commit.sha, force: false });
      return { commitUrl: `https://github.com/${HOMEPAGE.owner}/${HOMEPAGE.repo}/commit/${commit.sha}` };
    } catch (e) {
      // 同時に誰かが更新した場合は、最新に重ねてもう一度だけ試す
      if (e.status === 422 && attempt === 0) continue;
      throw e;
    }
  }
}
