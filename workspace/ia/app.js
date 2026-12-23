import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo",
  authDomain: "html-15e80.firebaseapp.com",
  databaseURL: "https://html-15e80-default-rtdb.firebaseio.com",
  projectId: "html-15e80",
  storageBucket: "html-15e80.firebasestorage.app",
  messagingSenderId: "1068148640439",
  appId: "1:1068148640439:web:1ac651348e624f6be41b32",
  measurementId: "G-7E1VWN07GM"
};
const API = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";
const LOGIN_URL = "https://kloewa.ooguy.com/";
const MAX_UPLOAD = 20 * 1024 * 1024;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const $ = id => document.getElementById(id);

// Ícones SVG (mesmo estilo "line icon" já usado no resto do app: stroke, sem preenchimento)
const ICONS = {
  pin:      `<svg class="ico" viewBox="0 0 24 24"><path d="M12 17v5M8 7l-3 3h14l-3-3M8 7V3h8v4"/></svg>`,
  edit:     `<svg class="ico" viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  trash:    `<svg class="ico" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6"/></svg>`,
  close:    `<svg class="ico" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  search:   `<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  checkOn:  `<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/></svg>`,
  checkOff: `<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/></svg>`
};

const S = {
  user:null, chatId:null, localTitle:"", chats:[], messages:[], sending:false, uploading:false,
  pendingFile:null, sugestoes:[], sugCarregadas:false,
  selectMode:false, selected:new Set()
};

const SUGESTOES = [
  "Listar as pastas do workspace",
  "Ler um arquivo e resumir",
  "Criar uma página HTML",
  "Explicar um trecho de código"
];

/* ---------- UI: menu, conectores, hash ---------- */
function abrirMenu() { $("app").classList.add("menu-open"); }
function fecharMenu() { $("app").classList.remove("menu-open"); }
function abrirConectores() { $("connModal").classList.add("open"); }
function fecharConectores() { $("connModal").classList.remove("open"); }

function chatIdDaUrl() { return decodeURIComponent(location.hash.slice(1)) || null; }
function setHash(id) {
  history.replaceState(null, "", location.pathname + location.search + (id ? "#" + encodeURIComponent(id) : ""));
  atualizarTopo();
}
function atualizarTopo() {
  const c = S.chats.find(x => x.id === S.chatId);
  $("chatTitle").textContent = S.chatId ? (c?.title || S.localTitle || "Conversa") : "Nova conversa";
  const tag = $("chatIdTag");
  if (S.chatId) {
    tag.textContent = "#" + S.chatId.slice(0, 8);
    tag.title = S.chatId;
    tag.classList.remove("hidden");
  } else {
    tag.classList.add("hidden");
  }
}

/* ---------- API (token na query string) ---------- */
async function token() { return await auth.currentUser.getIdToken(); }
const JSON_H = { "Content-Type": "application/json" };

async function apiGet(path) {
  const q = new URLSearchParams({ tokenid: await token() });
  const r = await fetch(API + path + "?" + q);
  const d = await r.json();
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}
async function apiPatch(path, body) {
  const q = new URLSearchParams({ tokenid: await token() });
  const r = await fetch(API + path + "?" + q, { method: "PATCH", headers: JSON_H, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}
async function apiDelete(path) {
  const q = new URLSearchParams({ tokenid: await token() });
  const r = await fetch(API + path + "?" + q, { method: "DELETE" });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}

/* ---------- Markdown seguro ---------- */
const EXT_RE = "txt|md|html?|css|js|mjs|json|csv|pdf|docx?|xlsx?|pptx?|png|jpe?g|gif|webp|svg|zip|py|xml|yaml|yml|sql|log";
const INLINE_SRC =
  "(`[^`\\n]+`)" +
  "|(\\*\\*[^*\\n]+?\\*\\*|__[^_\\n]+?__)" +
  "|(\\*[^*\\s][^*\\n]*?\\*|(?<![\\p{L}\\p{N}_])_[^_\\s][^_\\n]*?_(?![\\p{L}\\p{N}_]))" +
  "|(~~[^~\\n]+?~~)" +
  "|(\\[[^\\]\\n]+\\]\\((https?:\\/\\/[^\\s)]+)\\))" +
  "|(https?:\\/\\/[^\\s<]+[^\\s<.,;:!?)\\]])" +
  "|((?<![\\p{L}\\p{N}_./-])[\\p{L}\\p{N}_-]+(?:[\\/.][\\p{L}\\p{N}_-]+)*\\.(?:" + EXT_RE + ")(?![\\p{L}\\p{N}_]))";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function linkEl(url, label) {
  const a = el("a");
  a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
  a.textContent = label;
  return a;
}
function inline(text, parent) {
  const re = new RegExp(INLINE_SRC, "giu");
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
    last = m.index + m[0].length;
    let node;
    if (m[1]) { node = el("code", "md-code", m[1].slice(1, -1)); }
    else if (m[2]) { node = el("strong"); inline(m[2].slice(2, -2), node); }
    else if (m[3]) { node = el("em"); inline(m[3].slice(1, -1), node); }
    else if (m[4]) { node = el("del"); inline(m[4].slice(2, -2), node); }
    else if (m[5]) { node = linkEl(m[6], m[5].slice(1, m[5].lastIndexOf("]("))); }
    else if (m[7]) { node = linkEl(m[7], m[7]); }
    else { node = el("span", "md-file", m[8]); }
    parent.appendChild(node);
    if (m[0].length === 0) re.lastIndex++;
  }
  if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
}
function inlineLines(text, parent) {
  text.split("\n").forEach((p, idx) => { if (idx) parent.appendChild(el("br")); inline(p, parent); });
}
function codeBlock(lang, code) {
  const wrap = el("div", "md-pre");
  const head = el("div", "md-pre-head");
  head.appendChild(el("span", null, lang || "código"));
  const btn = el("button", "md-copy", "Copiar");
  btn.type = "button";
  btn.onclick = async () => {
    try { await navigator.clipboard.writeText(code); btn.textContent = "Copiado ✓"; }
    catch { btn.textContent = "Não copiou"; }
    setTimeout(() => { btn.textContent = "Copiar"; }, 1500);
  };
  head.appendChild(btn);
  const pre = el("pre");
  pre.appendChild(el("code", null, code));
  wrap.appendChild(head);
  wrap.appendChild(pre);
  return wrap;
}

const RE_FENCE = /^\s*```\s*([\w+#.-]*)\s*$/;
const RE_HEAD = /^(#{1,6})\s+(.*)$/;
const RE_HR = /^\s*([-*_])(\s*\1){2,}\s*$/;
const RE_LI = /^(\s*)([-*+]|\d+[.)-])\s+(.*)$/;
const RE_QUOTE = /^\s*>\s?(.*)$/;
const RE_TSEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function ehInicioBloco(line, next) {
  return RE_FENCE.test(line) || RE_HEAD.test(line) || RE_HR.test(line) || RE_LI.test(line) ||
    RE_QUOTE.test(line) || (line.includes("|") && next !== undefined && RE_TSEP.test(next));
}
function celulas(row) {
  let r = row.trim();
  if (r.startsWith("|")) r = r.slice(1);
  if (r.endsWith("|")) r = r.slice(0, -1);
  return r.split("|").map(c => c.trim());
}
function montarListas(items) {
  const roots = [], stack = [];
  for (const it of items) {
    while (stack.length && it.indent < stack[stack.length - 1].indent) stack.pop();
    let top = stack[stack.length - 1];
    if (!top || it.indent > top.indent) {
      const lista = el(it.ordered ? "ol" : "ul");
      if (it.ordered && it.num > 1) lista.start = it.num;
      if (top && top.lastLi) top.lastLi.appendChild(lista); else roots.push(lista);
      top = { indent: it.indent, el: lista, lastLi: null };
      stack.push(top);
    }
    const li = el("li");
    inlineLines(it.text, li);
    top.el.appendChild(li);
    top.lastLi = li;
  }
  return roots;
}
