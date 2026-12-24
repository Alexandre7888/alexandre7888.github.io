// widget.js — Kloewa IA Widget (React 18, UMD, sem build)
// Expõe window.KloewaIAWidget.{abrir, fechar, toggle, getChatId}
// Requer: react, react-dom/client (via CDN ou já carregados na página)
(function () {
  "use strict";

  const API = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";
  const LOGIN_URL = "https://kloewa.ooguy.com/";
  const MAX_PAGE_TEXT = 8000;

  // ---------- Firebase (mesma config do Workspace) ----------
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo",
    authDomain: "html-15e80.firebaseapp.com",
    databaseURL: "https://html-15e80-default-rtdb.firebaseio.com",
    projectId: "html-15e80",
    storageBucket: "html-15e80.firebasestorage.app",
    messagingSenderId: "1068148640439",
    appId: "1:1068148640439:web:1ac651348e624f6be41b32"
  };

  // ---------- Estado global (fora do React, pra sobreviver a re-renders) ----------
  const S = {
    auth: null,
    user: null,
    aberto: false,
    chatId: null,
    sincronizado: false,
    messages: [],
    sending: false,
    pendingFile: null,
    usage: null,
    root: null,
    container: null,
    listeners: new Set()
  };

  function notificar() { S.listeners.forEach(fn => { try { fn(); } catch {} }); }
  function subscribe(fn) { S.listeners.add(fn); return () => S.listeners.delete(fn); }

  // ---------- Firebase init ----------
  async function initFirebase() {
    try {
      const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
      const { getAuth, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
      const app = (getApps && getApps().length) ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
      S.auth = getAuth(app);
      onAuthStateChanged(S.auth, (u) => {
        S.user = u;
        notificar();
        if (u && S.aberto) abrirFluxoCompleto();
        if (!u && S.aberto) { S.messages = []; S.chatId = null; S.sincronizado = false; notificar(); }
      });
    } catch (e) {
      console.warn("[widget-ia] firebase:", e && e.message);
    }
  }

  async function token() {
    if (!S.auth || !S.auth.currentUser) throw new Error("Você precisa estar autenticado.");
    return await S.auth.currentUser.getIdToken(true);
  }
  const JSON_H = { "Content-Type": "application/json" };

  async function apiGet(path) {
    const q = new URLSearchParams({ tokenid: await token() });
    const r = await fetch(API + path + "?" + q, { headers: JSON_H });
    const d = await r.json();
    if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
    return d;
  }

  // ---------- Texto da página ----------
  function textoDaPagina() {
    try {
      const clone = document.body.cloneNode(true);
      clone.querySelectorAll("#kiaFab, #kiaPanel, #kloewa-ia-root").forEach(e => e.remove());
      const txt = (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
      return txt.slice(0, MAX_PAGE_TEXT);
    } catch { return ""; }
  }

  // ---------- Chat fixo ----------
  async function sincronizarChat() {
    try {
      const tokenid = await token();
      const r = await fetch(`${API}/api/ia/workspace-chat?tokenid=${encodeURIComponent(tokenid)}`, {
        method: "POST", headers: JSON_H,
        body: JSON.stringify({ pageUrl: location.href, pageText: textoDaPagina() })
      });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d || !d.ok) return null;
      S.chatId = d.chatId; S.sincronizado = true;
      return d.chatId;
    } catch { return null; }
  }

  async function carregarHistorico() {
    if (!S.chatId) return;
    try {
      const d = await apiGet(`/api/ia/chats/${encodeURIComponent(S.chatId)}`);
      const msgs = (d && d.chat && d.chat.messages) || d.messages || [];
      S.messages = msgs.map(m => ({ role: m.role, content: m.content, ts: m.ts }));
      notificar();
    } catch {}
  }

  async function carregarUso() {
    try {
      S.usage = await apiGet("/api/ia/usage");
      notificar();
    } catch {}
  }

  async function abrirFluxoCompleto() {
    if (!(S.auth && S.auth.currentUser)) return;
    await sincronizarChat();
    await carregarHistorico();
    carregarUso();
  }

  // ---------- Envio (streaming SSE) ----------
  async function enviarMensagem(msg) {
    if (S.sending) return;
    msg = (msg || "").trim();
    if (!msg) return;
    if (!(S.auth && S.auth.currentUser)) { notificar(); return; }
    if (!S.sincronizado) await sincronizarChat();

    S.sending = true;
    S.messages.push({ role: "user", content: msg, ts: Date.now() });
    notificar();

    // mensagem placeholder da IA
    const aiMsg = { role: "assistant", content: "", ts: Date.now() };
    S.messages.push(aiMsg);
    notificar();

    try {
      const tokenid = await token();
      const resp = await fetch(`${API}/api/ia/chat?tokenid=${encodeURIComponent(tokenid)}`, {
        method: "POST", headers: JSON_H,
        body: JSON.stringify({ chatId: S.chatId || undefined, message: msg })
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.erro || "Erro " + resp.status);
      }

      const reader = resp.body.getReader();
      const dec = new TextDecoder();
      let buf = "";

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
            if (ev === "chatId") S.chatId = obj.chatId;
            else if (ev === "delta") { aiMsg.content += obj.text; notificar(); }
            else if (ev === "error") { aiMsg.content += "\n\n[Erro: " + obj.erro + "]"; notificar(); }
          } catch {}
        }
      }
    } catch (e) {
      aiMsg.content = "Erro: " + (e.message || "desconhecido");
      notificar();
    } finally {
      S.sending = false;
      notificar();
      carregarUso();
    }
  }

  // ============================================================
  // COMPONENTES REACT (sem JSX — usando React.createElement)
  // ============================================================
  const React = window.React;
  const ReactDOMClient = window.ReactDOMClient;
  if (!React || !ReactDOMClient) {
    console.error("[widget-ia] React/ReactDOMClient não carregados. Adicione os CDNs antes deste script.");
    return;
  }
  const h = React.createElement;

  function Bolinha() {
    return h("span", { className: "kia-dot" + (S.user ? "" : " off") });
  }

  function Mensagem({ m }) {
    return h("div", { className: "kia-msg " + (m.role === "user" ? "user" : "assistant") }, m.content || "");
  }

  function Corpo() {
    const [tick, setTick] = React.useState(0);
    React.useEffect(() => subscribe(() => setTick(t => t + 1)), []);

    if (!S.user) {
      return h("div", { className: "kia-empty" },
        h("strong", null, "Você não está conectado"),
        h("br"),
        "Faça login na sua conta Kloewa para conversar com a IA.",
        h("br"),
        h("button", { type: "button", onClick: () => window.open(LOGIN_URL, "_blank", "noopener,noreferrer") }, "Fazer login")
      );
    }

    if (!S.messages.length) {
      return h("div", { className: "kia-empty" },
        h("strong", null, "Kloewa IA"),
        h("br"),
        "Já sei do que trata esta página. Pergunte algo sobre o seu workspace."
      );
    }

    return S.messages.map((m, i) => h(Mensagem, { key: i, m }));
  }

  function Painel() {
    const [tick, setTick] = React.useState(0);
    const [input, setInput] = React.useState("");
    React.useEffect(() => subscribe(() => setTick(t => t + 1)), []);

    const onKeyDown = (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        const v = input.trim();
        if (v) { enviarMensagem(v); setInput(""); }
      }
    };

    const onClickSend = () => {
      const v = input.trim();
      if (v) { enviarMensagem(v); setInput(""); }
    };

    return h("div", { id: "kiaPanel", className: S.aberto ? "open" : "" },
      h("div", { className: "kia-head" },
        h("h3", null, h(Bolinha), "Gerenciamento do Workspace"),
        h("button", { type: "button", title: "Fechar", onClick: fechar }, "✕")
      ),
      h("div", { className: "kia-body", id: "kiaBody" }, h(Corpo)),
      h("div", { className: "kia-compose" },
        h("div", { className: "kia-compose-row" },
          h("textarea", {
            id: "kiaInput", rows: 1,
            placeholder: "Pergunte algo sobre o seu workspace...",
            value: input,
            onChange: e => setInput(e.target.value),
            onKeyDown
          }),
          h("button", {
            className: "kia-send", id: "kiaSend", type: "button",
            disabled: S.sending,
            onClick: onClickSend
          }, S.sending ? "…" : "↑")
        )
      ),
      h("div", { className: "kia-foot" },
        h("small", { id: "kiaUsage" }, S.usage ? `Uso: ${S.usage.usado}/${S.usage.limite}` : ""),
        h("small", { id: "kiaSteps" }, S.sending ? "Pensando..." : "")
      )
    );
  }

  function Fab() {
    return h("button", {
      id: "kiaFab", title: "IA Kloewa", type: "button",
      onClick: toggle
    }, "💬");
  }

  function App() {
    return h(React.Fragment, null, h(Fab), h(Painel));
  }

  // ---------- CSS ----------
  function injetarCss() {
    if (document.getElementById("kloewa-widget-ia-css")) return;
    const css = `
      #kiaFab { position: fixed; bottom: 24px; right: 24px; width: 56px; height: 56px; border-radius: 50%; border: none; cursor: pointer; z-index: 10002; background: linear-gradient(135deg, #4f8cff, #7aa8ff); color: #fff; font-size: 24px; box-shadow: 0 8px 24px rgba(79,140,255,.45); transition: transform .2s; }
      #kiaFab:hover { transform: scale(1.06); }
      #kiaPanel { position: fixed; bottom: 92px; right: 24px; width: 380px; max-width: calc(100vw - 24px); height: 560px; max-height: calc(100vh - 120px); background: #101626; color: #e8eef8; border: 1px solid #1f2a44; border-radius: 16px; z-index: 10002; display: none; flex-direction: column; box-shadow: 0 16px 48px rgba(0,0,0,.6); overflow: hidden; font-family: 'Segoe UI', system-ui, sans-serif; }
      #kiaPanel.open { display: flex; }
      .kia-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; background: #151c30; border-bottom: 1px solid #1f2a44; }
      .kia-head h3 { font-size: .95rem; display: flex; align-items: center; gap: 8px; margin: 0; }
      .kia-dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; display: inline-block; }
      .kia-dot.off { background: #ef4444; }
      .kia-head button { background: transparent; border: none; color: #8fa0bd; cursor: pointer; padding: 4px; border-radius: 6px; }
      .kia-head button:hover { background: #101626; color: #e8eef8; }
      .kia-body { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
      .kia-msg { max-width: 85%; padding: 10px 12px; border-radius: 12px; font-size: .88rem; line-height: 1.45; white-space: pre-wrap; word-break: break-word; }
      .kia-msg.user { align-self: flex-end; background: #4f8cff; color: #fff; border-bottom-right-radius: 4px; }
      .kia-msg.assistant { align-self: flex-start; background: #151c30; border: 1px solid #1f2a44; border-bottom-left-radius: 4px; }
      .kia-empty { text-align: center; color: #8fa0bd; font-size: .85rem; padding: 30px 10px; line-height: 1.6; }
      .kia-empty button { margin-top: 12px; padding: 8px 16px; border-radius: 8px; border: none; background: #4f8cff; color: #fff; cursor: pointer; font: inherit; font-size: .85rem; }
      .kia-compose { border-top: 1px solid #1f2a44; background: #151c30; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
      .kia-compose-row { display: flex; gap: 8px; align-items: flex-end; }
      .kia-compose textarea { flex: 1; resize: none; min-height: 38px; max-height: 120px; padding: 9px 12px; border-radius: 10px; background: #0a0e1a; border: 1px solid #1f2a44; color: #e8eef8; font: inherit; font-size: .88rem; outline: none; }
      .kia-compose textarea:focus { border-color: #4f8cff; }
      .kia-send { width: 40px; height: 40px; border-radius: 10px; border: none; background: #4f8cff; color: #fff; cursor: pointer; font-size: 18px; }
      .kia-send:disabled { opacity: .5; cursor: not-allowed; }
      .kia-foot { padding: 6px 12px; border-top: 1px solid #1f2a44; font-size: .7rem; color: #8fa0bd; display: flex; justify-content: space-between; }
    `;
    const style = document.createElement("style");
    style.id = "kloewa-widget-ia-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ---------- Montagem React ----------
  function montar() {
    if (S.root) return;
    injetarCss();
    S.container = document.createElement("div");
    S.container.id = "kloewa-ia-root";
    document.body.appendChild(S.container);
    S.root = ReactDOMClient.createRoot(S.container);
    S.root.render(h(App));
  }

  function desmontar() {
    if (S.root) { S.root.unmount(); S.root = null; }
    if (S.container) { S.container.remove(); S.container = null; }
  }

  // ---------- API pública ----------
  function abrir() {
    montar();
    S.aberto = true;
    notificar();
    if (S.auth && S.auth.currentUser) abrirFluxoCompleto();
  }
  function fechar() { S.aberto = false; notificar(); }
  function toggle() { S.aberto ? fechar() : abrir(); }

  window.KloewaIAWidget = {
    abrir, fechar, toggle,
    getChatId: () => S.chatId,
    _state: S
  };

  // ---------- Boot ----------
  initFirebase();
})();