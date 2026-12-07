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

// path にファイルを置く（すでにあれば上書き）
export async function putFile(path, bytes, message) {
  const t = token.get();
  if (!t) throw new Error("この端末には鍵が登録されていません。");
  const url = `${API}/repos/${HOMEPAGE.owner}/${HOMEPAGE.repo}/contents/${path}`;
  const content = toBase64(bytes);
  for (let attempt = 0; attempt < 2; attempt++) {
    let sha;
    const g = await fetch(`${url}?ref=${encodeURIComponent(HOMEPAGE.branch)}`, { headers: headers(t), cache: "no-store" });
    if (g.ok) sha = (await g.json()).sha;
    else if (g.status !== 404) throw new Error(await errorText(g));
    const body = { message, content, branch: HOMEPAGE.branch };
    if (sha) body.sha = sha;
    const r = await fetch(url, { method: "PUT", headers: { ...headers(t), "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) {
      const j = await r.json();
      return { replaced: !!sha, commitUrl: j.commit && j.commit.html_url, fileUrl: HOMEPAGE.site + path };
    }
    // 同時に誰かが更新した場合は、最新を確かめてもう一度だけ試す
    if (r.status === 409 && attempt === 0) continue;
    throw new Error(await errorText(r));
  }
}
