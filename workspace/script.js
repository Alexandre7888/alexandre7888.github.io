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
const IA_PAGE_URL = "https://kloewa.ooguy.com/workspace/ia/";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const isTouch = window.matchMedia("(pointer: coarse)").matches || 'ontouchstart' in window;
const S = { user: null, folder: "root", files: [], folders: [], q: "", notifs: [], loaded: false, pendingFile: null };
const $ = id => document.getElementById(id);

const CORES = ["#a8c7fa", "#c4a7f7", "#22c55e", "#fbbf24", "#ef4444", "#f472b6"];
let cores = {}, ordem = 1;
const sanitizeId = id => String(id || "").replace(/[.$#\[\]\/]/g, "_");
const publicShares = {};

// ============================================================
// ⭐ PROGRESSO DE MÍDIA (localStorage)
// ============================================================
const MEDIA_PREFIX = "kloewa_media_";
const mediaKey = id => `${MEDIA_PREFIX}${id}`;

function salvarProgressoMedia(id, tipo, currentTime, duration) {
  try {
    if (!id || !isFinite(currentTime)) return;
    if (currentTime < 1) { localStorage.removeItem(mediaKey(id)); return; }
    if (duration && currentTime >= duration - 3) { localStorage.removeItem(mediaKey(id)); return; }
    localStorage.setItem(mediaKey(id), JSON.stringify({ tipo, currentTime, duration, ts: Date.now() }));
  } catch {}
}

function lerProgressoMedia(id) {
  try {
    const raw = localStorage.getItem(mediaKey(id));
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || !isFinite(d.currentTime)) return null;
    if (Date.now() - (d.ts || 0) > 7 * 24 * 60 * 60 * 1000) { localStorage.removeItem(mediaKey(id)); return null; }
    if (d.currentTime < 1) return null;
    if (d.duration && d.currentTime >= d.duration - 3) return null;
    return d;
  } catch { return null; }
}

function limparProgressoMedia(id) { try { localStorage.removeItem(mediaKey(id)); } catch {} }

// ---------- Ícones ----------
const P = {
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  image: "M4 5h16v14H4zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM20 15l-5-5-9 9",
  pdf: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  users: "M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  plus: "M12 5v14M5 12h14",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
  back: "M15 18l-6-6 6-6",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  down: "M12 4v12M7 11l5 5 5-5M4 20h16",
  move: "M5 12h14M13 6l6 6-6 6",
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  share: "M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13",
  dots: "M12 6h.01M12 12h.01M12 18h.01",
  close: "M18 6L6 18M6 6l12 12",
  play: "M8 5v14l11-7z",
  pause: "M6 5h4v14H6zM14 5h4v14h-4z",
  vol: "M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07",
  mute: "M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6",
  external: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"
};
function icon(name) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", P[name] || P.pdf); s.appendChild(p); return s;
}
function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  kids.flat().forEach(k => e.append(k));
  return e;
}
const withIcon = (name, text) => [icon(name), text];

function showToast(msg, type = "info") {
  const t = el("div", { class: "toast " + type, role: "status" }, msg);
  $("toasts").append(t); setTimeout(() => t.remove(), 3800);
}

// ---------- API ----------
async function token() { return await auth.currentUser.getIdToken(true); }
const JSON_H = { "Content-Type": "application/json" };
const NET_ERR = "Erro de conexão. Verifique sua internet.";
async function parse(r) {
  let d; try { d = await r.json(); } catch { throw new Error(NET_ERR); }
  if (!r.ok || d.ok === false) {
    const err = new Error(d.error || d.erro || d.message || "Erro " + r.status);
    err.status = r.status;
    throw err;
  }
  return d;
}
async function post(path, body) {
  const r = await fetch(API + path, { method: "POST", headers: JSON_H, body: JSON.stringify({ tokenid: await token(), ...body }) });
  return parse(r);
}
async function get(path, params = {}) {
  const q = new URLSearchParams({ tokenid: await token(), ...params });
  return parse(await fetch(API + path + "?" + q, { headers: JSON_H }));
}
async function fetchBlob(path, params = {}) {
  const q = new URLSearchParams({ tokenid: await token(), ...params });
  const r = await fetch(API + path + "?" + q, { headers: JSON_H });
  if (r.status === 401) {
    showToast("Sessão expirada. Faça login novamente.", "error");
    setTimeout(() => location.replace(LOGIN_URL), 1500);
    throw new Error("Sessão expirada");
  }
  if (!r.ok) throw new Error("Falha ao carregar arquivo (" + r.status + ")");
  return { blob: await r.blob(), contentType: r.headers.get("Content-Type") || "" };
}
async function run(fn, okMsg) {
  try { const d = await fn(); if (okMsg) showToast(okMsg, "success"); return d; }
  catch (e) { showToast(e instanceof TypeError ? NET_ERR : (e.message || NET_ERR), "error"); return null; }
}

async function travarBotao(btn, texto, fn) {
  if (btn.dataset.lock === "1") return null;
  btn.dataset.lock = "1";
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.replaceChildren(el("span", { class: "spin" }), texto || "Aguarde...");
  try { return await fn(); }
  finally { btn.dataset.lock = ""; btn.disabled = false; btn.innerHTML = original; }
}
async function travarTodos(btns, fn) {
  if (btns.some(b => b.dataset.lock === "1")) return null;
  const originais = btns.map(b => b.innerHTML);
  btns.forEach(b => { b.dataset.lock = "1"; b.disabled = true; });
  try { return await fn(); }
  finally { btns.forEach((b, i) => { b.dataset.lock = ""; b.disabled = false; b.innerHTML = originais[i]; }); }
}

// ============================================================
// CAMINHOS / URL
//   pasta:    #oi/ll/
//   arquivo:  #oi/ll/{id}
//   raiz:     (sem hash)
// ============================================================
const paiDe = p => {
  const s = String(p || "").split("/").filter(Boolean);
  s.pop();
  return s.length ? s.join("/") : "root";
};

function hashDe(pasta, arquivoId = null) {
  const segs = (!pasta || pasta === "root") ? [] : String(pasta).split("/").filter(Boolean).map(encodeURIComponent);
  if (arquivoId) return "#" + [...segs, encodeURIComponent(arquivoId)].join("/");
  return segs.length ? "#" + segs.join("/") + "/" : "";
}
const urlComHash = h => location.pathname + location.search + h;

function lerHash() {
  const raw = location.hash.slice(1);
  if (!raw) return { folder: "root", fileId: null };
  const terminaComBarra = raw.endsWith("/");
  const segs = raw.split("/").filter(Boolean).map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  let fileId = null;
  if (!terminaComBarra && segs.length) fileId = segs.pop();
  const folder = segs.join("/").split("/").filter(Boolean).join("/");
  return { folder: folder || "root", fileId };
}

const idItem = i => i._t === "folder" ? (i.key || i.id) : i.id;

let fecharViewerAtual = null;

async function load() {
  const { folder, fileId } = lerHash();
  S.folder = folder;
  S.pendingFile = fileId;
  S.loaded = false;
  if (!fileId && fecharViewerAtual) fecharViewerAtual(false);

  const titulo = S.folder === "root" ? "Meu Workspace" : S.folder;
  $("title").replaceChildren(icon("folder"), titulo);

  if (S.folder !== "root") {
    const voltar = paiDe(S.folder);
    const b = el("button", { class: "btn", onclick: () => { location.hash = hashDe(voltar); } },
      ...withIcon("back", voltar !== "root" ? "Voltar" : "Raiz"));
    $("title").prepend(b);
  }

  $("grid").replaceChildren(el("div", { class: "empty" }, "Carregando..."));

  try {
    const d = await get("/api/workspace/list", { folder: S.folder });
    S.files = d.files || [];
    S.folders = d.folders || [];
    S.loaded = true;
    render();

    if (S.pendingFile) {
      const alvo = S.files.find(f => f.id === S.pendingFile);
      S.pendingFile = null;
      if (alvo) { if (!document.querySelector(".viewer-ov")) viewFile({ ...alvo, _t: "file" }); }
      else history.replaceState(null, "", urlComHash(hashDe(S.folder)));
    }
  } catch (e) {
    $("grid").replaceChildren(el("div", { class: "empty" }, e.status === 404 ? "Pasta não encontrada." : "Erro ao carregar."));
    showToast("Erro ao carregar: " + e.message, "error");
  }
}

const isImg = f => /^image\//.test(f.type || f.mimeType || "") || /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(f.name || "");
const isPdf = f => /pdf/.test(f.type || f.mimeType || "") || /\.pdf$/i.test(f.name || "");
const isVideo = f => /^video\//.test(f.type || "") || /\.(mp4|webm|mov|m4v|ogv)$/i.test(f.name || "");
const isAudio = f => /^audio\//.test(f.type || "") || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name || "");
const isText = f => /^text\//.test(f.type || "") || /\.(txt|md|csv|json|log|xml|html|css|js|ts)$/i.test(f.name || "");
const isRecv = f => f.received && !f.accepted;
const privIcon = p => p === "public" ? "globe" : p === "restricted" ? "users" : "lock";
const tipo = n => /\.pdf$/i.test(n) ? "pdf" : /\.(xlsx?|csv)$/i.test(n) ? "planilha" : /\.apk$/i.test(n) ? "apk"
  : /\.(mp4|mov|webm)$/i.test(n) ? "video" : /\.(docx?|txt)$/i.test(n) ? "doc" : "";

function render() {
  const q = S.q.toLowerCase();
  const items = [
    ...S.folders.map(x => ({ ...x, _t: "folder" })),
    ...S.files.map(x => ({ ...x, _t: "file" }))
  ].filter(i => (i.name || "").toLowerCase().includes(q));

  items.sort((a, b) => {
    const fa = a._t === "folder" ? 0 : 1;
    const fb2 = b._t === "folder" ? 0 : 1;
    if (fa !== fb2) return fa - fb2;
    return ordem * ((a.name || "").localeCompare(b.name || "", "pt-BR"));
  });

  const g = $("grid"); g.replaceChildren();
  if (!items.length) { g.append(el("div", { class: "empty" }, S.q ? "Nenhum item encontrado." : "Pasta vazia.")); return; }
  items.forEach(i => g.append(card(i)));
}

function card(i) {
  const thumb = el("div", { class: "thumb" });
  if (i._t === "folder") thumb.append(icon("folder"));
  else if (isImg(i)) {
    thumb.append(icon("image"));
    const path = isRecv(i) ? "/api/workspace/preview/" + i.id : "/api/workspace/view/" + i.id;
    fetchBlob(path, { owner: i.ownerUid || "", type: "file" }).then(({ blob }) => {
      const u = URL.createObjectURL(blob);
      const im = el("img", { src: u, alt: "", class: isRecv(i) ? "blur" : "" });
      thumb.replaceChildren(im);
    }).catch(() => {});
  } else if (isVideo(i)) thumb.append(icon("video"));
  else if (isAudio(i)) thumb.append(icon("audio"));
  else thumb.append(icon(isPdf(i) ? "pdf" : "pdf"));

  const kind = i._t === "file" ? tipo(i.name || "") : "";
  const idParaCard = i.id || i.key;
  const attrs = { class: "card", tabindex: "0", "data-id": idParaCard };
  if (kind) attrs["data-kind"] = kind;

  const c = el("div", attrs, thumb,
    el("div", { class: "meta" }, el("span", { class: "n", title: i.name }, i.name || ""), icon(privIcon(i.privacy))));

  const corId = sanitizeId(idParaCard);
  if (cores[corId]) c.style.setProperty("--c", cores[corId]);

  const dots = el("button", { class: "dots", type: "button", "aria-label": "Opções" }, icon("dots"));
  const abrirCtx = e => {
    e.preventDefault(); e.stopPropagation();
    showCtx(e.clientX || e.touches?.[0]?.clientX || 0, e.clientY || e.touches?.[0]?.clientY || 0, i);
  };
  dots.addEventListener("click", abrirCtx);
  dots.addEventListener("touchstart", e => { e.stopPropagation(); }, { passive: true });
  dots.addEventListener("touchend", e => { e.preventDefault(); e.stopPropagation(); abrirCtx(e); }, { passive: false });
  c.append(dots);

  if (i._t === "file") {
    const trash = el("button", { class: "trash", type: "button", "aria-label": "Excluir" }, icon("trash"));
    trash.addEventListener("click", e => { e.stopPropagation(); askDelete(i); });
    trash.addEventListener("touchstart", e => { e.stopPropagation(); }, { passive: true });
    trash.addEventListener("touchend", e => { e.preventDefault(); e.stopPropagation(); askDelete(i); }, { passive: false });
    c.append(trash);

    if (isRecv(i)) {
      const accBtn = el("button", { class: "btn pri", type: "button" }, "Aceitar");
      accBtn.addEventListener("click", e => { e.stopPropagation(); acceptFile(i); });
      accBtn.addEventListener("touchend", e => { e.preventDefault(); e.stopPropagation(); acceptFile(i); }, { passive: false });
      c.append(el("div", { class: "accept" }, accBtn));
    }
  }

  let pressTimer = null;
  let longPressFired = false;
  c.addEventListener("contextmenu", e => { if (!isTouch) { e.preventDefault(); showCtx(e.clientX, e.clientY, i); } });
  c.addEventListener("touchstart", e => {
    if (!isTouch) return;
    longPressFired = false;
    const t = e.touches[0];
    pressTimer = setTimeout(() => { longPressFired = true; showCtx(t.clientX, t.clientY, i); }, 500);
  }, { passive: true });
  c.addEventListener("touchend", e => {
    if (!isTouch) return;
    clearTimeout(pressTimer);
    if (longPressFired) { e.preventDefault(); return; }
    if (e.target.closest(".dots, .trash, .accept, button")) return;
    open(i);
  });
  c.addEventListener("touchmove", () => { clearTimeout(pressTimer); }, { passive: true });
  c.addEventListener("click", e => {
    if (isTouch) return;
    if (e.button !== 0) return;
    if (e.target.closest(".dots, .trash, .accept, button")) return;
    open(i);
  });
  return c;
}

function open(i) {
  if (i._t === "folder") {
    const caminho = i.key || (S.folder === "root" ? i.id : `${S.folder}/${i.id}`);
    location.hash = hashDe(caminho);
    return;
  }
  if (isRecv(i)) { showToast("Aceite o arquivo para visualizar.", "info"); return; }

  const novoHash = hashDe(S.folder, i.id);
  if (location.hash !== novoHash) history.replaceState(null, "", urlComHash(novoHash));

  viewFile(i);
}

function showCtx(x, y, i) {
  const f = i._t === "file";
  const recv = isRecv(i);
  const idCor = i.id || i.key;
  const items = [
    f && !recv && ["eye", "Visualizar", () => open(i)],
    f && !recv && ["down", "Baixar", () => downloadFile(i)],
    f && !recv && ["share", "Compartilhar", () => shareNative(i)],
    !recv && ["move", "Mover", () => moveItem(i)],
    !recv && ["edit", "Renomear", () => rename(i)],
    !recv && ["lock", "Privacidade", () => privacyModal(i)],
    !recv && ["dots", "Alterar cor", () => escolherCor(idCor)],
    f && ["link", "Link público", () => publicLink(i)],
    f && ["mail", "Compartilhar por e-mail", () => shareMail(i)],
    ["trash", i._t === "folder" ? "Excluir pasta" : "Excluir", () => askDelete(i), "dng"]
  ].filter(Boolean);
  const m = $("ctx"); m.replaceChildren();
  items.forEach(([ic, label, fn, cls]) => {
    const btn = el("button", { class: cls || "", type: "button" }, icon(ic), label);
    btn.addEventListener("click", ev => { ev.stopPropagation(); hideCtx(); fn(); });
    btn.addEventListener("touchend", ev => { ev.preventDefault(); ev.stopPropagation(); hideCtx(); fn(); }, { passive: false });
    m.append(btn);
  });
  m.classList.remove("hidden");
  const w = m.offsetWidth || 200, h = m.offsetHeight || 240;
  m.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + "px";
  m.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + "px";
}
const hideCtx = () => $("ctx").classList.add("hidden");
document.addEventListener("click", hideCtx);
document.addEventListener("keydown", e => { if (e.key === "Escape") hideCtx(); });

// ---------- Modais ----------
function modal(title, body, actions = []) {
  const ov = el("div", { class: "ov", onmousedown: e => { if (e.target === ov && !ov.dataset.lock) ov.remove(); } });
  const m = el("div", { class: "modal", role: "dialog", "aria-label": title }, el("h3", {}, title), body, el("div", { class: "row" }, actions));
  ov.append(m); document.body.append(ov);
  const f = m.querySelector("input,button"); if (f) f.focus();
  return ov;
}
const closeBtn = ov => el("button", { class: "btn", type: "button", onclick: () => ov.remove() }, "Cancelar");

function promptModal(title, label, value, confirmText, onOk) {
  const inp = el("input", { class: "input", value: value || "", placeholder: label });
  let ov;
  const ok = el("button", { class: "btn pri", type: "button" }, confirmText);
  ok.onclick = () => travarBotao(ok, "Aguarde...", async () => {
    const v = inp.value.trim();
    if (!v) return;
    ov.dataset.lock = "1";
    try { await onOk(v); ov.remove(); }
    finally { delete ov.dataset.lock; }
  });
  inp.addEventListener("keydown", e => { if (e.key === "Enter") ok.click(); });
  ov = modal(title, inp, [closeBtn({ remove: () => ov.remove() }), ok]);
  inp.select();
}

function newFolder() {
  promptModal("Nova pasta", "Nome da pasta", "", "Criar", async name => {
    await run(() => post("/api/workspace/folder/create", { folderName: name, parent: S.folder }), "Pasta criada");
    load();
  });
}

function rename(i) {
  promptModal("Renomear", "Novo nome", i.name, "Salvar", async name => {
    await run(() => post("/api/workspace/rename", {
      id: idItem(i),
      type: i._t,
      newName: name,
      parent: S.folder
    }), "Renomeado");
    load();
  });
}

function moveItem(i) {
  const sel = el("select", { class: "input" });
  sel.append(el("option", { value: "root" }, "Raiz"));

  if (S.folder !== "root") {
    const pai = paiDe(S.folder);
    if (pai !== "root") sel.append(el("option", { value: pai }, "Pasta acima (" + pai + ")"));
  }
  S.folders
    .filter(f => (f.key || f.id) !== (i.key || i.id))
    .forEach(f => sel.append(el("option", { value: f.key || f.id }, f.key || f.name)));

  let ov;
  const ok = el("button", { class: "btn pri", type: "button" }, "Mover");
  ok.onclick = () => travarBotao(ok, "Movendo...", async () => {
    const d = await run(() => post("/api/workspace/move", {
      itemId: idItem(i),
      itemType: i._t,
      targetFolderId: sel.value,
      sourceFolderId: S.folder
    }), "Item movido");
    if (d) { ov.remove(); load(); }
  });
  ov = modal("Mover para", sel, [closeBtn({ remove: () => ov.remove() }), ok]);
}

function askDelete(i) {
  const isFolder = i._t === "folder";
  const body = el("p", {}, isFolder
    ? `Excluir a pasta "${i.name}" e todo o seu conteúdo? Esta ação não pode ser desfeita.`
    : `Excluir o arquivo "${i.name}"? Esta ação não pode ser desfeita.`);
  let ov;
  const ok = el("button", { class: "btn pri", type: "button", style: "background:var(--err);border-color:var(--err)" }, "Excluir");
  ok.onclick = () => travarBotao(ok, "Excluindo...", async () => {
    const payload = isFolder
      ? { fileId: idItem(i), type: "folder", folderKey: S.folder }
      : { fileId: i.id, type: "file", folderKey: S.folder, ikFileId: i.ikFileId };
    const d = await run(() => post("/api/workspace/delete", payload), isFolder ? "Pasta excluída" : "Arquivo excluído");
    if (d) { ov.remove(); load(); atualizarUso(); }
  });
  ov = modal(isFolder ? "Excluir pasta" : "Excluir arquivo", body, [closeBtn({ remove: () => ov.remove() }), ok]);
}

function privacyModal(i, onDone) {
  const defs = [["private", "lock", "Privado", "Só você acessa"], ["restricted", "users", "Restrito", "Só pessoas com acesso"], ["public", "globe", "Público", "Qualquer pessoa com o link"]];
  const wrap = el("div", { style: "display:grid;gap:8px" });
  const btns = defs.map(([val, ic, name, desc]) => {
    const b = el("button", { class: "opt" + ((i.privacy || "private") === val ? " on" : ""), type: "button", onclick: async () => {
      btns.forEach(x => x.disabled = true); ov.dataset.lock = "1";
      const sp = el("span", { class: "spin" }); b.append(sp);
      const d = await run(() => post("/api/workspace/privacy", { itemId: idItem(i), type: i._t, privacy: val, folder: S.folder }));
      if (d) {
        i.privacy = val;
        showToast("Privacidade atualizada", "success");
        load();
        if (typeof onDone === "function") onDone(val);
      } else { sp.remove(); btns.forEach(x => x.disabled = false); }
      delete ov.dataset.lock;
      if (d) ov.remove();
    } }, icon(ic), el("span", {}, name, el("small", {}, desc)));
    return b;
  });
  wrap.append(...btns);
  const ov = modal("Privacidade", wrap, [closeBtn({ remove: () => { if (!ov.dataset.lock) ov.remove(); } })]);
}

function escolherCor(id) {
  if (!id) { showToast("Item sem identificador.", "error"); return; }
  const corId = sanitizeId(id);
  const linha = el("div", { class: "cores" });
  let ov;
  const btns = [];
  for (const cor of [...CORES, null]) {
    const b = el("button", { class: "cor", type: "button", "aria-label": cor || "Cor padrão" }, cor ? "" : "Padrão");
    if (cor) b.style.background = cor;
    b.onclick = () => travarTodos(btns, async () => {
      try {
        const r = await fetch(API + "/api/workspace/color", {
          method: "POST", headers: JSON_H,
          body: JSON.stringify({ tokenid: await token(), itemId: id, color: cor })
        });
        const d = await parse(r);
        if (d.ok === false) throw new Error(d.erro || d.error || "Servidor recusou");
        if (cor) cores[corId] = cor; else delete cores[corId];
        render();
        ov.remove();
        showToast("Cor atualizada", "success");
      } catch (e) {
        showToast("A cor não foi salva: " + (e.message || "erro desconhecido"), "error");
      }
    });
    btns.push(b);
    linha.append(b);
  }
  ov = modal("Alterar cor", linha, [closeBtn({ remove: () => ov.remove() })]);
}

// ---------- LINK PÚBLICO ----------
function garantirPublico(i) {
  if ((i.privacy || "private") === "public") return true;
  showToast("Para gerar o link, mude a privacidade para Público.", "info");
  privacyModal(i, (novaPriv) => {
    if (novaPriv === "public") gerarLinkPublico(i);
  });
  return false;
}

async function gerarLinkPublico(i) {
  const chaveCache = idItem(i);
  if (publicShares[chaveCache]) return publicShares[chaveCache].shareUrl;
  const d = await run(() => post("/api/workspace/public-share", { itemId: idItem(i), type: i._t, folder: S.folder }));
  if (!d || !d.shareUrl) {
    if (d) showToast("O servidor não devolveu o link público.", "error");
    return null;
  }
  const shareId = new URL(d.shareUrl).searchParams.get("share");
  publicShares[chaveCache] = { shareId, shareUrl: d.shareUrl };
  return d.shareUrl;
}

async function publicLink(i) {
  if (!garantirPublico(i)) return;
  const url = await gerarLinkPublico(i);
  if (!url) return;
  const inp = el("input", { class: "input", id: "publicUrl", readonly: "", value: url });
  const cp = el("button", { class: "btn pri", type: "button" }, ...withIcon("link", "Copiar Link"));
  cp.onclick = () => travarBotao(cp, "Copiando...", async () => {
    try { await navigator.clipboard.writeText(inp.value); } catch { inp.select(); document.execCommand("copy"); }
    showToast("Link copiado!", "success");
  });
  const ov = modal("Link público", inp, [closeBtn({ remove: () => ov.remove() }), cp]);
}

async function shareNative(i) {
  if (!garantirPublico(i)) return;
  const url = await gerarLinkPublico(i);
  if (!url) return;
  if (navigator.share) {
    try { await navigator.share({ title: i.name || "Arquivo", text: "Compartilhado do Workspace", url }); }
    catch (e) { if (e.name !== "AbortError") showToast("Erro: " + e.message, "error"); }
  } else {
    try { await navigator.clipboard.writeText(url); showToast("Link copiado!", "success"); }
    catch { showToast("Link: " + url, "info"); }
  }
}

function shareMail(i) {
  if (!garantirPublico(i)) return;
  promptModal("Compartilhar por e-mail", "E-mail do destinatário", "", "Compartilhar", async email => {
    const url = await gerarLinkPublico(i);
    if (!url) return;
    await run(() => post("/api/workspace/share", { fileId: i.id, email, shareUrl: url }), "Compartilhado");
  });
}

async function downloadFile(i) {
  try {
    showToast("Preparando download...", "info");
    const q = new URLSearchParams({ tokenid: await token(), owner: i.ownerUid || "", type: "file", download: "true" });
    const r = await fetch(API + "/api/workspace/view/" + i.id + "?" + q, { headers: JSON_H });
    if (!r.ok) {
      if (r.status === 401) { showToast("Sessão expirada. Faça login novamente.", "error"); setTimeout(() => location.replace(LOGIN_URL), 1500); return; }
      throw new Error("Falha ao baixar (" + r.status + ")");
    }
    let fileName = i.name || "arquivo";
    const cd = r.headers.get("Content-Disposition") || r.headers.get("content-disposition");
    if (cd) {
      const m1 = cd.match(/filename\*=UTF-8''([^;]+)/i);
      const m2 = cd.match(/filename="?([^";]+)"?/i);
      const raw = (m1 && m1[1]) || (m2 && m2[1]);
      if (raw) { try { fileName = decodeURIComponent(raw.replace(/^"|"$/g, "")); } catch { fileName = raw; } }
    }
    if (!/\.[a-z0-9]{2,5}$/i.test(fileName)) {
      const ct = r.headers.get("Content-Type") || "";
      const extMap = { "image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp", "application/pdf": ".pdf", "video/mp4": ".mp4", "audio/mpeg": ".mp3", "application/zip": ".zip", "text/plain": ".txt" };
      fileName += extMap[ct] || "";
    }
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = el("a", { href: url, download: fileName });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast("Download iniciado: " + fileName, "success");
  } catch (e) { showToast("Erro ao baixar: " + e.message, "error"); }
}

async function acceptFile(i) {
  const btn = document.querySelector(`.card[data-id="${i.id}"] .accept .btn`);
  if (btn) {
    await travarBotao(btn, "Aceitando...", async () => {
      const d = await run(() => post("/api/workspace/share/accept", { fileId: i.id }), "Arquivo aceito");
      if (d) { load(); atualizarUso(); }
    });
  } else {
    if (await run(() => post("/api/workspace/share/accept", { fileId: i.id }), "Arquivo aceito")) {
      load(); atualizarUso();
    }
  }
}

// ============================================================
// VISUALIZADOR COM PROGRESSO
// ============================================================
const fmtTime = s => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return m + ":" + String(sec).padStart(2, "0");
};

function perguntarContinuar(nome, progresso) {
  return new Promise(resolve => {
    const body = el("div", { style: "display:flex;flex-direction:column;gap:10px" },
      el("p", {}, `Você parou "${nome}" em ${fmtTime(progresso.currentTime)}. Deseja continuar de onde parou?`)
    );
    let decidido = false;
    const decidir = val => { if (decidido) return; decidido = true; ov.remove(); resolve(val); };

    const btnContinuar = el("button", { class: "btn pri", type: "button" }, `Continuar (${fmtTime(progresso.currentTime)})`);
    const btnInicio = el("button", { class: "btn", type: "button" }, "Começar do início");
    btnContinuar.onclick = () => decidir(true);
    btnInicio.onclick = () => decidir(false);

    const ov = modal("Continuar de onde parou?", body, [btnInicio, btnContinuar]);
    ov.addEventListener("mousedown", e => { if (e.target === ov) decidir(false); });
  });
}

async function viewFile(i) {
  const ov = el("div", { class: "viewer-ov" });
  const top = el("div", { class: "viewer-top" },
    el("div", { class: "viewer-title", title: i.name }, i.name || "Arquivo"),
    el("div", { class: "viewer-actions" },
      el("button", { class: "ibtn", type: "button", title: "Baixar", onclick: () => { downloadFile(i); } }, icon("down")),
      el("button", { class: "ibtn", type: "button", title: "Abrir em nova aba", onclick: () => { if (currentBlobUrl) window.open(currentBlobUrl, "_blank"); } }, icon("external")),
      el("button", { class: "ibtn", type: "button", title: "Fechar", onclick: () => closeViewer(true) }, icon("close"))
    )
  );
  const body = el("div", { class: "viewer-body" }, el("div", { class: "spin" }));
  ov.append(top, body);
  document.body.append(ov);
  document.body.style.overflow = "hidden";

  let currentBlobUrl = null;
  let midiaAtual = null;

  function closeViewer(restaurarHash = true) {
    if (midiaAtual) {
      const { el: mediaEl, tipo, id } = midiaAtual;
      try {
        if (!mediaEl.paused) mediaEl.pause();
        salvarProgressoMedia(id, tipo, mediaEl.currentTime, mediaEl.duration);
        mediaEl.removeAttribute("src");
        mediaEl.load();
      } catch {}
      midiaAtual = null;
    }
    if (currentBlobUrl) { URL.revokeObjectURL(currentBlobUrl); currentBlobUrl = null; }
    ov.remove();
    document.body.style.overflow = "";
    document.removeEventListener("keydown", onKey);
    if (fecharViewerAtual === closeViewer) fecharViewerAtual = null;
    if (restaurarHash !== false) history.replaceState(null, "", urlComHash(hashDe(S.folder)));
  }
  fecharViewerAtual = closeViewer;
  function onKey(e) { if (e.key === "Escape") closeViewer(true); }
  document.addEventListener("keydown", onKey);
  ov.addEventListener("click", e => { if (e.target === ov) closeViewer(true); });

  try {
    const path = isRecv(i) ? "/api/workspace/preview/" + i.id : "/api/workspace/view/" + i.id;
    const { blob, contentType } = await fetchBlob(path, { owner: i.ownerUid || "", type: "file" });
    const url = URL.createObjectURL(blob);
    currentBlobUrl = url;

    let view;
    if (isImg(i) || contentType.startsWith("image/")) {
      view = el("div", { class: "viewer-img" }, el("img", { src: url, alt: i.name || "" }));
    } else if (isVideo(i) || contentType.startsWith("video/")) {
      view = buildVideoPlayer(url, i, (mediaEl) => { midiaAtual = { el: mediaEl, tipo: "video", id: i.id }; });
    } else if (isAudio(i) || contentType.startsWith("audio/")) {
      view = buildAudioPlayer(url, i.name || "Áudio", i, (mediaEl) => { midiaAtual = { el: mediaEl, tipo: "audio", id: i.id }; });
    } else if (isPdf(i) || contentType === "application/pdf") {
      view = el("div", { class: "viewer-pdf" }, el("iframe", { src: url, title: i.name || "PDF" }));
    } else if (isText(i) || contentType.startsWith("text/")) {
      const textBlob = blob.size > 200 * 1024 ? blob.slice(0, 200 * 1024) : blob;
      const txt = await textBlob.text();
      view = el("div", { class: "viewer-text" }, el("pre", {}, txt + (blob.size > 200 * 1024 ? "\n\n… (arquivo truncado em 200 KB)" : "")));
    } else {
      view = el("div", { class: "viewer-noprev" },
        el("p", {}, "Pré-visualização não disponível para este tipo de arquivo."),
        el("button", { class: "btn pri", type: "button", onclick: () => downloadFile(i) }, ...withIcon("down", "Baixar arquivo"))
      );
    }
    body.replaceChildren(view);
  } catch (e) {
    body.replaceChildren(el("div", { class: "viewer-noprev" },
      el("p", {}, "Erro ao carregar: " + (e.message || "desconhecido")),
      el("button", { class: "btn", type: "button", onclick: () => closeViewer(true) }, "Fechar")
    ));
  }
}

function buildVideoPlayer(url, item, registrar) {
  const video = el("video", { src: url, controls: "controls", autoplay: "", playsinline: "" });
  const wrap = el("div", { class: "viewer-video" }, video);

  (async () => {
    const prog = lerProgressoMedia(item.id);
    if (!prog || prog.tipo !== "video") return;
    const continuar = await perguntarContinuar(item.name || "Vídeo", prog);
    if (continuar) { video.currentTime = prog.currentTime; }
    else { limparProgressoMedia(item.id); }
  })();

  video.addEventListener("timeupdate", () => {
    if (!video.duration) return;
    const t = video.currentTime;
    if (Math.floor(t) % 5 === 0) salvarProgressoMedia(item.id, "video", t, video.duration);
  });
  video.addEventListener("ended", () => { limparProgressoMedia(item.id); });

  if (registrar) registrar(video);
  return wrap;
}

function buildAudioPlayer(url, nome, item, registrar) {
  const audio = el("audio", { src: url, preload: "metadata" });
  const playBtn = el("button", { class: "ap-btn", type: "button", title: "Play/Pause" }, icon("play"));
  const seek = el("input", { type: "range", class: "ap-seek", min: "0", max: "100", value: "0", step: "0.1" });
  const cur = el("span", { class: "ap-time" }, "0:00");
  const tot = el("span", { class: "ap-time" }, "0:00");
  const volBtn = el("button", { class: "ap-btn", type: "button", title: "Volume" }, icon("vol"));
  const vol = el("input", { type: "range", class: "ap-vol", min: "0", max: "1", step: "0.05", value: "1" });
  const wrap = el("div", { class: "ap" },
    el("div", { class: "ap-name" }, nome),
    el("div", { class: "ap-controls" }, playBtn, cur, seek, tot, volBtn, vol)
  );

  let playing = false;
  const setPlay = () => { playBtn.replaceChildren(icon(playing ? "pause" : "play")); };
  playBtn.onclick = () => { if (audio.paused) { audio.play(); playing = true; } else { audio.pause(); playing = false; } setPlay(); };
  audio.onplay = () => { playing = true; setPlay(); };
  audio.onpause = () => { playing = false; setPlay(); };
  audio.onended = () => { playing = false; setPlay(); limparProgressoMedia(item.id); };
  audio.onloadedmetadata = () => { tot.textContent = fmtTime(audio.duration); };
  audio.ontimeupdate = () => {
    cur.textContent = fmtTime(audio.currentTime);
    if (audio.duration) seek.value = (audio.currentTime / audio.duration) * 100;
    if (audio.duration && Math.floor(audio.currentTime) % 5 === 0) {
      salvarProgressoMedia(item.id, "audio", audio.currentTime, audio.duration);
    }
  };
  seek.oninput = () => { if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration; };
  vol.oninput = () => { audio.volume = Number(vol.value); };
  volBtn.onclick = () => { audio.muted = !audio.muted; volBtn.replaceChildren(icon(audio.muted ? "mute" : "vol")); };

  (async () => {
    const prog = lerProgressoMedia(item.id);
    if (!prog || prog.tipo !== "audio") return;
    const continuar = await perguntarContinuar(item.name || nome, prog);
    if (continuar) { audio.currentTime = prog.currentTime; playBtn.onclick(); }
    else { limparProgressoMedia(item.id); }
  })();

  if (registrar) registrar(audio);
  return wrap;
}

// ---------- NOTIFICAÇÕES ----------
async function loadNotifs() {
  const d = await get("/api/workspace/notifications").catch(() => null);
  S.notifs = (d && (d.notifications || d.items)) || [];
  const b = $("badge"); b.textContent = S.notifs.length; b.classList.toggle("hidden", !S.notifs.length);
}
function notifModal() {
  const box = el("div", { style: "display:grid;gap:8px" });
  if (!S.notifs.length) box.append(el("p", { style: "color:var(--mut)" }, "Nenhuma notificação."));
  S.notifs.forEach(n => box.append(el("div", { class: "note" }, el("span", {}, n.message || n.title || "Notificação"))));
  const ov = modal("Notificações", box, [closeBtn({ remove: () => ov.remove() })]);
}

// ---------- UPLOAD ----------
async function uploadFiles(list) {
  const files = [...list]; if (!files.length) return;
  const pastaDestino = S.folder;
  const name = el("div", {}), bar = el("i"), cnt = el("small", { style: "color:var(--mut)" });
  const ov = modal("Enviando arquivos", el("div", { style: "display:grid;gap:10px" }, name, el("div", { class: "pbar" }, bar), cnt), []);
  ov.dataset.lock = "1";
  for (let n = 0; n < files.length; n++) {
    const f = files[n];
    name.textContent = f.name; cnt.textContent = `Arquivo ${n + 1} de ${files.length}`; bar.style.width = "0";
    try {
      const fd = new FormData();
      fd.append("tokenid", await token()); fd.append("file", f); fd.append("filename", f.name);
      fd.append("filetype", f.type || "application/octet-stream"); fd.append("folder", pastaDestino);
      await new Promise((res, rej) => {
        const x = new XMLHttpRequest();
        x.open("POST", API + "/api/workspace/upload");
        x.upload.onprogress = e => { if (e.lengthComputable) bar.style.width = (e.loaded / e.total * 100) + "%"; };
        x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch {} x.status < 300 && d.ok !== false ? res() : rej(new Error(d.error || d.erro || "Falha no envio")); };
        x.onerror = () => rej(new Error("Erro de rede"));
        x.send(fd);
      });
      showToast(f.name + " enviado", "success");
    } catch (e) { showToast(e.message, "error"); }
  }
  ov.remove();
  load(); atualizarUso();
}

// ---------- DRAG & DROP ----------
let dragDepth = 0;
addEventListener("dragenter", e => { if (!S.user) return; e.preventDefault(); dragDepth++; $("dropOv").classList.remove("hidden"); });
addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; $("dropOv").classList.add("hidden"); } });
addEventListener("dragover", e => e.preventDefault());
addEventListener("drop", e => { e.preventDefault(); dragDepth = 0; $("dropOv").classList.add("hidden"); if (S.user && e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files); });

async function receberArquivoPublico() {
  const params = new URLSearchParams(location.search);
  const fileId = params.get("id");
  const ownerUid = params.get("owner");
  const type = params.get("type") || "file";
  if (!fileId) return false;
  showToast("Salvando arquivo no seu Workspace...", "info");
  try {
    const res = await post("/api/workspace/add-reference", { fileId, ownerUid: ownerUid || "root", itemType: type });
    if (res && res.ok) {
      showToast(res.mensagem || "Arquivo salvo no Workspace!", "success");
      window.history.replaceState({}, "", location.pathname + location.hash);
      await load();
      return true;
    } else showToast(res?.erro || "Não foi possível salvar.", "error");
  } catch (e) { showToast("Erro ao salvar: " + e.message, "error"); }
  return false;
}

// ---------- USO ----------
const tamanho = b => b >= 1073741824 ? (b / 1073741824).toFixed(2) + " GB" : (b / 1048576).toFixed(1) + " MB";
async function atualizarUso() {
  try {
    const u = await get("/api/workspace/usage");
    $("usoBarra").style.width = (u.percentage || 0) + "%";
    $("usoTexto").textContent = `${tamanho(u.usedBytes || 0)} de ${tamanho(u.limitBytes || 0)} usados (${u.percentage || 0}%). ${tamanho(u.remainingBytes || 0)} livres.`;
  } catch { $("usoTexto").textContent = "Não foi possível carregar."; }
}

// ---------- SIDEBAR ----------
$("inicio").onclick = () => { location.hash = ""; $("side").classList.remove("open"); };
$("menuBtn").onclick = e => { e.stopPropagation(); $("side").classList.toggle("open"); };
document.addEventListener("click", e => {
  const s = $("side");
  if (s.classList.contains("open") && !s.contains(e.target) && e.target !== $("menuBtn")) s.classList.remove("open");
});

// ---------- VISTA / ORDEM ----------
$("bVista").onclick = () => {
  const lista = $("grid").classList.toggle("lista");
  $("bVista").textContent = lista ? "Grade" : "Lista";
  try { localStorage.setItem("kloewa_vista", lista ? "lista" : "grade"); } catch {}
};
try { if (localStorage.getItem("kloewa_vista") === "lista") $("bVista").click(); } catch {}

$("bOrdem").onclick = () => {
  ordem *= -1;
  $("bOrdem").textContent = ordem > 0 ? "Nome ↑" : "Nome ↓";
  render();
};

// ---------- SSE ----------
let es = null;
let sseTimer = null;

async function iniciarSSE() {
  if (es || !auth.currentUser || document.hidden) return;
  const tokenid = await auth.currentUser.getIdToken(true);
  es = new EventSource(`${API}/api/workspace/upload-events?tokenid=${encodeURIComponent(tokenid)}`);
  es.addEventListener("connected", () => {});
  es.addEventListener("progress", (ev) => {
    try {
      const d = JSON.parse(ev.data);
      if (d.status === "uploading") mostrarUploadRemoto(d);
      else if (d.status === "done") {
        esconderUploadRemoto();
        showToast(`"${d.fileName}" enviado por outro dispositivo`, "success");
        const jaTem = S.files.some(f => f.id === d.uploadId) || (S.files || []).some(f => f.name === d.fileName);
        if (!jaTem) load();
      } else if (d.status === "error") {
        esconderUploadRemoto();
        if (d.error) showToast(`Falha no envio de "${d.fileName}": ${d.error}`, "error");
      }
    } catch {}
  });
  es.onerror = () => {
    fecharSSE();
    clearTimeout(sseTimer);
    sseTimer = setTimeout(() => { if (auth.currentUser && !document.hidden) iniciarSSE(); }, 60000);
  };
}

function fecharSSE() { if (es) { try { es.close(); } catch {} es = null; } }

function mostrarUploadRemoto(d) {
  const box = $("remoteUpload"); if (!box) return;
  box.classList.remove("hidden");
  $("ruFile").textContent = d.fileName || "—";
  $("ruBar").style.width = (d.percentage || 0) + "%";
  $("ruPct").textContent = (d.percentage || 0) + "%";
}
function esconderUploadRemoto() { const box = $("remoteUpload"); if (box) box.classList.add("hidden"); }

document.addEventListener("visibilitychange", () => {
  if (document.hidden) { fecharSSE(); esconderUploadRemoto(); }
  else if (auth.currentUser) iniciarSSE();
});

// ---------- AUTH ----------
onAuthStateChanged(auth, async u => {
  S.user = u;
  if (!u) { fecharSSE(); esconderUploadRemoto(); location.replace(LOGIN_URL); return; }
  $("app").classList.remove("hidden");
  atualizarUso();
  try { cores = (await get("/api/workspace/color")).colors || {}; } catch {}
  await receberArquivoPublico();
  load(); loadNotifs();
  iniciarSSE();
});

// ---------- WIRE UP ----------
$("bNewFolder").append(...withIcon("plus", "Nova pasta"));
$("bUpload").append(...withIcon("upload", "Upload"));
$("bNotif").prepend(icon("bell"));
$("searchWrap").prepend(icon("search"));
$("bNewFolder").onclick = newFolder;
$("bUpload").onclick = () => $("fileIn").click();
$("bNotif").onclick = notifModal;
$("fileIn").onchange = e => { uploadFiles(e.target.files); e.target.value = ""; };
$("q").oninput = e => { S.q = e.target.value; render(); };
addEventListener("hashchange", () => { if (S.user) load(); });

// ============================================================
// ⭐ BOTÃO DA IA — abre o chat incorporado (iframe) num modal
// Não redireciona e não usa widget flutuante.
// ============================================================
(function wireBotaoIA() {
  const btn = $("bIA");
  if (!btn) return;

  let iaOverlay = null;

  function fecharIa() {
    if (!iaOverlay) return;
    iaOverlay.remove();
    iaOverlay = null;
    document.body.style.overflow = "";
    document.removeEventListener("keydown", onKeyIa);
  }

  function onKeyIa(e) {
    if (e.key === "Escape") fecharIa();
  }

  function abrirIa() {
    if (iaOverlay) return;
    document.body.style.overflow = "hidden";

    iaOverlay = el("div", {
      class: "ov",
      style: "z-index:10001;padding:16px;",
      onmousedown: (e) => { if (e.target === iaOverlay) fecharIa(); }
    });

    const box = el("div", {
      style: "width:min(100%, 920px);height:min(86vh, 760px);background:var(--surface,#101626);border:1px solid var(--border,#1f2a44);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.7);"
    });

    const head = el("div", {
      style: "display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border,#1f2a44);background:var(--surface-2,#151c30);"
    });
    head.append(
      el("div", { style: "display:flex;align-items:center;gap:8px;font-weight:600;font-size:.95rem;" },
        el("span", { style: "width:8px;height:8px;border-radius:50%;background:var(--ok,#22c55e);display:inline-block;" }),
        "Kloewa IA"
      )
    );
    const fecharBtn = el("button", { type: "button", title: "Fechar", style: "background:transparent;border:none;color:var(--text-2,#8fa0bd);cursor:pointer;padding:4px 8px;border-radius:8px;font-size:1.1rem;" }, "✕");
    fecharBtn.onclick = fecharIa;
    head.append(fecharBtn);

    const iframe = el("iframe", {
      src: IA_PAGE_URL,
      title: "Kloewa IA",
      allow: "clipboard-write",
      style: "flex:1;width:100%;border:none;background:var(--bg-1,#0a0e1a);"
    });

    box.append(head, iframe);
    iaOverlay.append(box);
    document.body.append(iaOverlay);

    document.addEventListener("keydown", onKeyIa);
  }

  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    abrirIa();
  });
})();

// ---------- APP SHELL ----------
function montarAppShell() {
  if (typeof AppShell === "undefined") return;
  try {
    const shell = new AppShell();
    if (!shell.mounted) shell.mount();
  } catch (e) { console.error("Erro no AppShell:", e); }
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", montarAppShell, { once: true });
} else {
  montarAppShell();
}