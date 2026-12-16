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

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const $ = id => document.getElementById(id);

const S = {
  user: null,
  chatId: null,
  chats: [],
  messages: [],
  connectors: { workspace: false, youtube: false },
  sending: false,
  pendingFile: null
};

async function token() { return await auth.currentUser.getIdToken(true); }
const JSON_H = { "Content-Type": "application/json" };

async function apiGet(path) {
  const q = new URLSearchParams({ tokenid: await token() });
  const r = await fetch(API + path + "?" + q, { headers: JSON_H });
  const d = await r.json();
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}
async function apiPost(path, body) {
  const r = await fetch(API + path, {
    method: "POST", headers: JSON_H,
    body: JSON.stringify({ tokenid: await token(), ...body })
  });
  const d = await r.json();
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}

function renderMensagens() {
  const box = $("messages");
  box.replaceChildren();
  if (!S.messages.length) {
    box.innerHTML = `<div class="ia-empty"><strong>Kloewa IA</strong><br>Pergunte algo ou envie uma imagem/PDF.<br><small>Você pode pedir para analisar, resumir ou gerar código/HTML.</small></div>`;
    return;
  }
  for (const m of S.messages) {
    const div = document.createElement("div");
    div.className = "ia-msg " + (m.role === "user" ? "user" : "assistant");
    div.textContent = m.content || "";
    box.appendChild(div);
  }
  box.scrollTop = box.scrollHeight;
}

function addMensagem(role, content) {
  S.messages.push({ role, content, ts: Date.now() });
  renderMensagens();
}

function addStep(text) {
  const box = $("messages");
  const div = document.createElement("div");
  div.className = "ia-msg step";
  div.textContent = "⏳ " + text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

async function carregarConectores() {
  try {
    const d = await apiGet("/api/ia/connectors");
    S.connectors = d.connectors || { workspace: false, youtube: false };
    atualizarBotaoConector();
  } catch {}
}

function atualizarBotaoConector() {
  const btn = $("btnConnWorkspace");
  if (!btn) return;
  if (S.connectors.workspace) {
    btn.textContent = "Conectado ✓";
    btn.classList.remove("pri");
    btn.disabled = true;
  } else {
    btn.textContent = "Conectar";
    btn.classList.add("pri");
    btn.disabled = false;
  }
}

async function conectarWorkspace() {
  const btn = $("btnConnWorkspace");
  if (S.connectors.workspace) return;
  btn.disabled = true;
  btn.innerHTML = `<span class="spin"></span> Conectando...`;
  try {
    const d = await apiPost("/api/ia/connectors", { name: "workspace", active: true });
    S.connectors = d.connectors || S.connectors;
    atualizarBotaoConector();
  } catch (e) {
    btn.disabled = false;
    btn.textContent = "Conectar";
    alert("Erro ao conectar: " + e.message);
  }
}

async function carregarChats() {
  try {
    const d = await apiGet("/api/ia/chats");
    S.chats = d.chats || [];
    const side = $("sideChats");
    side.replaceChildren();
    for (const c of S.chats) {
      const b = document.createElement("button");
      b.className = "chat-item" + (c.id === S.chatId ? " active" : "");
      b.textContent = c.title || "Conversa";
      b.onclick = () => abrirChat(c.id);
      side.appendChild(b);
    }
  } catch {}
}

async function abrirChat(chatId) {
  S.chatId = chatId;
  try {
    const d = await apiGet("/api/ia/chats/" + encodeURIComponent(chatId));
    S.messages = d.messages || [];
    renderMensagens();
    carregarChats();
  } catch (e) {
    alert("Erro ao abrir conversa: " + e.message);
  }
}

function novoChat() {
  S.chatId = null;
  S.messages = [];
  S.pendingFile = null;
  $("fileChip").classList.add("hidden");
  renderMensagens();
  carregarChats();
}

async function carregarUso() {
  try {
    const d = await apiGet("/api/ia/usage");
    $("usageTxt").textContent = `Uso hoje: ${d.usado}/${d.limite} (${d.restante} restantes)`;
  } catch {
    $("usageTxt").textContent = "";
  }
}

async function enviarMensagem() {
  if (S.sending) return;
  const msg = $("inputMsg").value.trim();
  if (!msg && !S.pendingFile) return;

  S.sending = true;
  $("btnSend").disabled = true;
  $("stepsTxt").textContent = "Pensando...";

  const file = S.pendingFile;
  addMensagem("user", msg || (file ? `(arquivo: ${file.name})` : ""));
  $("inputMsg").value = "";
  S.pendingFile = null;
  $("fileChip").classList.add("hidden");

  const body = {
    chatId: S.chatId || undefined,
    message: msg,
    fileId: file?.id || undefined,
    fileType: file?.type || undefined,
    fileName: file?.name || undefined,
    mode: /crie|gerar|html|css|js|programa|código|site|app/i.test(msg) ? "code" : undefined
  };

  try {
    const tokenid = await token();
    const resp = await fetch(`${API}/api/ia/chat?tokenid=${encodeURIComponent(tokenid)}`, {
      method: "POST",
      headers: JSON_H,
      body: JSON.stringify(body)
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.erro || "Erro " + resp.status);
    }

    const reader = resp.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let msgDiv = null;

    const appendDelta = (text) => {
      if (!msgDiv) {
        msgDiv = document.createElement("div");
        msgDiv.className = "ia-msg assistant";
        $("messages").appendChild(msgDiv);
      }
      msgDiv.textContent += text;
      $("messages").scrollTop = $("messages").scrollHeight;
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const partes = buf.split("\n\n");
      buf = partes.pop() || "";
      for (const p of partes) {
        const linhas = p.split("\n");
        let ev = "message", data = "";
        for (const l of linhas) {
          if (l.startsWith("event: ")) ev = l.slice(7).trim();
          else if (l.startsWith("data: ")) data += l.slice(6).trim();
        }
        if (!data) continue;
        try {
          const obj = JSON.parse(data);
          if (ev === "chatId") { S.chatId = obj.chatId; }
          else if (ev === "step") { addStep(obj.text); }
          else if (ev === "delta") { appendDelta(obj.text); }
          else if (ev === "error") { addMensagem("assistant", "Erro: " + obj.erro); }
        } catch {}
      }
    }
  } catch (e) {
    addMensagem("assistant", "Erro: " + e.message);
  } finally {
    S.sending = false;
    $("btnSend").disabled = false;
    $("stepsTxt").textContent = "";
    carregarChats();
    carregarUso();
  }
}

// Arquivo vindo do Workspace via ?fileId=&fileType=&fileName=
function lerArquivoDaUrl() {
  const p = new URLSearchParams(location.search);
  const id = p.get("fileId");
  if (!id) return;
  S.pendingFile = { id, type: p.get("fileType") || "application/octet-stream", name: p.get("fileName") || "arquivo" };
  $("fileChipName").textContent = "📎 " + S.pendingFile.name;
  $("fileChip").classList.remove("hidden");
}

onAuthStateChanged(auth, async u => {
  S.user = u;
  if (!u) { location.replace(LOGIN_URL); return; }
  await carregarConectores();
  await carregarChats();
  await carregarUso();
  lerArquivoDaUrl();
  renderMensagens();
});

$("btnConnWorkspace").onclick = conectarWorkspace;
$("btnNewChat").onclick = novoChat;
$("btnSend").onclick = enviarMensagem;
$("inputMsg").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviarMensagem(); }
});
$("fileChipRemove").onclick = () => {
  S.pendingFile = null;
  $("fileChip").classList.add("hidden");
};
