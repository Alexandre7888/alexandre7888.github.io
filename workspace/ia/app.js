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

const S = { user:null, chatId:null, localTitle:"", chats:[], messages:[], sending:false, uploading:false, pendingFile:null };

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

/* ---------- Mensagens ---------- */
function renderMensagens() {
  const box = $("messages");
  box.replaceChildren();
  if (!S.messages.length) {
    const e = document.createElement("div");
    e.className = "ia-empty";
    e.innerHTML = `<div class="hero-dot"></div><h2>Como posso ajudar?</h2><p>Pergunte algo ou anexe um arquivo com o clipe.</p><div class="chips"></div>`;
    const chips = e.querySelector(".chips");
    for (const s of SUGESTOES) {
      const b = document.createElement("button");
      b.className = "chip";
      b.textContent = s;
      b.onclick = () => { $("inputMsg").value = s; $("inputMsg").focus(); };
      chips.appendChild(b);
    }
    box.appendChild(e);
    return;
  }
  for (const m of S.messages) {
    const div = document.createElement("div");
    div.className = "ia-msg " + (m.role === "user" ? "user" : "assistant");
    div.textContent = (m.anexo?.fileName ? "📎 " + m.anexo.fileName + "\n" : "") + (m.content || "");
    box.appendChild(div);
  }
  box.scrollTop = box.scrollHeight;
}

function addMensagem(role, content, extra) { S.messages.push({ role, content, ts: Date.now(), ...extra }); renderMensagens(); }
function addStep(text) {
  const box = $("messages");
  const d = document.createElement("div");
  d.className = "ia-msg step";
  d.textContent = "⏳ " + text;
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}
function addAviso(text) {
  const box = $("messages");
  const d = document.createElement("div");
  d.className = "ia-msg aviso";
  d.style.cssText = "align-self:flex-start;color:#f59e0b;font-size:.8rem;padding:6px 10px;border:1px dashed #f59e0b;border-radius:8px;";
  d.textContent = "⚠️ " + text;
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
}
function removerSteps() { document.querySelectorAll(".ia-msg.step").forEach(el => el.remove()); }

/* ---------- Chats (menu hambúrguer) ---------- */
function renderLista() {
  const side = $("sideChats");
  side.replaceChildren();
  if (!S.chats.length) {
    const v = document.createElement("div");
    v.className = "drawer-label";
    v.textContent = "Nenhuma conversa ainda";
    side.appendChild(v);
    return;
  }
  for (const c of S.chats) {
    const b = document.createElement("button");
    b.className = "chat-item" + (c.id === S.chatId ? " active" : "");
    b.textContent = c.title || "Conversa";
    b.onclick = () => abrirChat(c.id);
    side.appendChild(b);
  }
}

// Garante que a conversa atual aparece no menu na hora, mesmo antes do servidor listar
function garantirChatNaLista() {
  if (!S.chatId) return;
  if (!S.chats.some(c => c.id === S.chatId)) {
    S.chats.unshift({ id: S.chatId, title: S.localTitle || "Conversa", updatedAt: Date.now() });
  }
  renderLista();
  atualizarTopo();
}

async function carregarChats() {
  try {
    const d = await apiGet("/api/ia/chats");
    S.chats = d.chats || [];
  } catch {}
  // se o servidor ainda não listou a conversa aberta, mantém ela no menu
  if (S.chatId && S.messages.length && !S.chats.some(c => c.id === S.chatId)) {
    S.chats.unshift({ id: S.chatId, title: S.localTitle || "Conversa", updatedAt: Date.now() });
  }
  renderLista();
  atualizarTopo();
}

async function abrirChat(chatId) {
  S.chatId = chatId;
  S.localTitle = "";
  setHash(chatId);
  fecharMenu();
  try {
    const d = await apiGet("/api/ia/chats/" + encodeURIComponent(chatId));
    S.messages = d.messages || [];
    renderMensagens();
    carregarChats();
  } catch (e) {
    alert("Erro ao abrir conversa: " + e.message);
    novoChat();
  }
}

function novoChat() {
  S.chatId = null; S.localTitle = ""; S.messages = []; limparArquivo();
  setHash(null);
  fecharMenu();
  renderMensagens();
  carregarChats();
}

async function carregarUso() {
  try {
    const d = await apiGet("/api/ia/usage");
    $("usageTxt").textContent = `Uso hoje: ${d.usado}/${d.limite} (${d.restante} restantes)`;
  } catch { $("usageTxt").textContent = ""; }
}

/* ---------- Arquivo anexado ---------- */
function mostrarArquivo() {
  if (!S.pendingFile) return;
  $("fileChipName").textContent = "📎 " + S.pendingFile.name;
  $("fileChip").classList.remove("hidden");
}
function limparArquivo() {
  S.pendingFile = null;
  $("fileChip").classList.add("hidden");
  $("fileInput").value = "";
}

/* Escolher o arquivo só guarda ele localmente. O upload só acontece
   quando apertar enviar, em enviarMensagem(). */
function selecionarArquivo(file) {
  if (!file) return;
  if (file.size > MAX_UPLOAD) { alert("Arquivo muito grande (máximo 20 MB)."); $("fileInput").value = ""; return; }
  S.pendingFile = file;
  mostrarArquivo();
}

async function subirArquivo(file) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("filename", file.name);
  fd.append("filetype", file.type || "application/octet-stream");
  const r = await fetch(`${API}/api/ia/upload?tokenid=${encodeURIComponent(await token())}`, { method: "POST", body: fd });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false || !d.file?.id) throw new Error(d.erro || "Erro " + r.status);
  return d.file;
}

/* ---------- Envio (streaming SSE) ---------- */
async function enviarMensagem() {
  if (S.sending || S.uploading) return;
  const msg = $("inputMsg").value.trim();
  const file = S.pendingFile;
  if (!msg && !file) return;
  S.sending = true; $("btnSend").disabled = true; $("stepsTxt").textContent = "Pensando...";

  let fileId;
  if (file) {
    S.uploading = true; $("stepsTxt").textContent = "Enviando arquivo para o Workspace...";
    try {
      const up = await subirArquivo(file);
      fileId = up.id;
    } catch (e) {
      alert("Erro ao enviar arquivo: " + e.message);
      S.uploading = false; S.sending = false; $("btnSend").disabled = false; $("stepsTxt").textContent = "";
      return;
    } finally {
      S.uploading = false;
    }
    $("stepsTxt").textContent = "Pensando...";
  }

  if (!S.chatId) S.localTitle = (msg || (file ? file.name : "") || "Conversa").slice(0, 60);

  addMensagem("user", msg || (file ? `(arquivo: ${file.name})` : ""), file ? { anexo: { fileName: file.name } } : undefined);
  $("inputMsg").value = ""; $("inputMsg").style.height = "auto";
  limparArquivo();

  const body = {
    chatId: S.chatId || undefined,
    message: msg,
    fileId: fileId || undefined,
    mode: /(^|[^\p{L}])(crie|criar|gerar|gere|html|css|js|programa|c[óo]digo|site|app)(?![\p{L}])/iu.test(msg) ? "code" : undefined
  };

  try {
    const tokenid = await token();
    const resp = await fetch(`${API}/api/ia/chat?tokenid=${encodeURIComponent(tokenid)}`, {
      method: "POST", headers: JSON_H, body: JSON.stringify(body)
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.erro || "Erro " + resp.status);
    }

    const reader = resp.body.getReader();
    const dec = new TextDecoder();
    let buf = "", msgDiv = null, full = "";

    const appendDelta = (text) => {
      if (!msgDiv) {
        removerSteps();
        msgDiv = document.createElement("div");
        msgDiv.className = "ia-msg assistant";
        $("messages").appendChild(msgDiv);
      }
      full += text;
      msgDiv.textContent = full;
      $("messages").scrollTop = $("messages").scrollHeight;
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const partes = buf.split("\n\n"); buf = partes.pop() || "";
      for (const p of partes) {
        let ev = "message", data = "";
        for (const l of p.split("\n")) {
          if (l.startsWith("event: ")) ev = l.slice(7).trim();
          else if (l.startsWith("data: ")) data += (data ? "\n" : "") + l.slice(6);
        }
        if (!data) continue;
        try {
          const obj = JSON.parse(data);
          if (ev === "chatId") { S.chatId = obj.chatId; setHash(obj.chatId); garantirChatNaLista(); }
          else if (ev === "step") addStep(obj.text);
          else if (ev === "delta") appendDelta(obj.text);
          else if (ev === "warn") addAviso(obj.erro);
          else if (ev === "error") {
            if (full) { S.messages.push({ role:"assistant", content:full, ts:Date.now() }); full = ""; }
            msgDiv = null;
            addMensagem("assistant", "Erro: " + obj.erro);
          }
        } catch {}
      }
    }
    if (full) S.messages.push({ role:"assistant", content:full, ts:Date.now() });
  } catch (e) {
    addMensagem("assistant", "Erro: " + e.message);
  } finally {
    removerSteps();
    S.sending = false; $("btnSend").disabled = false; $("stepsTxt").textContent = "";
    carregarChats(); carregarUso();
  }
}

/* ---------- Inicialização ---------- */
onAuthStateChanged(auth, async u => {
  S.user = u;
  if (!u) { location.replace(LOGIN_URL); return; }
  await carregarChats(); await carregarUso();
  const h = chatIdDaUrl();
  if (h) await abrirChat(h); else renderMensagens();
});

window.addEventListener("hashchange", () => {
  const h = chatIdDaUrl();
  if (h && h !== S.chatId) abrirChat(h);
  else if (!h && S.chatId) novoChat();
});

$("btnMenu").onclick = abrirMenu;
$("btnCloseMenu").onclick = fecharMenu;
$("backdrop").onclick = fecharMenu;
$("btnConnectors").onclick = abrirConectores;
$("btnCloseConn").onclick = fecharConectores;
$("connModal").addEventListener("click", e => { if (e.target.id === "connModal") fecharConectores(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { fecharConectores(); fecharMenu(); } });

$("btnNewChat").onclick = novoChat;
$("btnSend").onclick = enviarMensagem;
$("btnAttach").onclick = () => $("fileInput").click();
$("fileInput").addEventListener("change", e => selecionarArquivo(e.target.files[0]));
$("inputMsg").addEventListener("input", e => {
  const t = e.target;
  t.style.height = "auto";
  t.style.height = Math.min(t.scrollHeight, 160) + "px";
});
$("inputMsg").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviarMensagem(); }
});
$("fileChipRemove").onclick = limparArquivo;
