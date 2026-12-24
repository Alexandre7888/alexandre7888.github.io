(function () {
  "use strict";

  const API = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";
  const LOGIN_URL = "https://kloewa.ooguy.com/";
  const MAX_PAGE_TEXT = 8000;
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo",
    authDomain: "html-15e80.firebaseapp.com",
    databaseURL: "https://html-15e80-default-rtdb.firebaseio.com",
    projectId: "html-15e80",
    storageBucket: "html-15e80.firebasestorage.app",
    messagingSenderId: "1068148640439",
    appId: "1:1068148640439:web:1ac651348e624f6be41b32"
  };

  // ---------- Estado ----------
  const S = {
    auth: null,
    user: null,
    aberto: false,
    chatId: null,
    sincronizado: false,
    chats: [],
    messages: [],
    sending: false,
    pendingFile: null,
    fbReady: false        // 🔧 novo: indica se o Firebase já inicializou
  };

  // ---------- Ícones ----------
  const IC = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>'
  };

  function el(tag, attrs, kids) {
    const e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(k => {
        if (k === "class") e.className = attrs[k];
        else if (k === "style") e.setAttribute("style", attrs[k]);
        else if (k.startsWith("on") && typeof attrs[k] === "function") {
          e.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        } else e.setAttribute(k, attrs[k]);
      });
    }
    (kids || []).forEach(k => {
      if (k == null) return;
      e.appendChild(typeof k === "string" ? document.createTextNode(k) : k);
    });
    return e;
  }

  // ---------- CSS ----------
  function injetarCss() {
    if (document.getElementById("kloewa-widget-ia-css")) return;
    const css = `
      #kiaFab {
        position: fixed; bottom: 24px; right: 24px; width: 56px; height: 56px;
        border-radius: 50%; border: none; cursor: pointer; z-index: 10002;
        background: linear-gradient(135deg, var(--accent, #4f8cff), var(--accent-2, #7aa8ff));
        color: #fff; display: flex; align-items: center; justify-content: center;
        box-shadow: 0 8px 24px rgba(79,140,255,.45);
        transition: transform .2s;
      }
      #kiaFab:hover { transform: scale(1.06); }
      #kiaFab svg { width: 26px; height: 26px; }
      #kiaPanel {
        position: fixed; bottom: 92px; right: 24px;
        width: 380px; max-width: calc(100vw - 24px);
        height: 560px; max-height: calc(100vh - 120px);
        background: var(--surface, #101626); color: var(--text, #e8eef8);
        border: 1px solid var(--border, #1f2a44); border-radius: 16px;
        z-index: 10002; display: none; flex-direction: column;
        box-shadow: 0 16px 48px rgba(0,0,0,.6); overflow: hidden;
        font-family: 'Segoe UI', system-ui, sans-serif;
      }
      #kiaPanel.open { display: flex; }
      .kia-head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 14px; background: var(--surface-2, #151c30);
        border-bottom: 1px solid var(--border, #1f2a44);
      }
      .kia-head h3 { font-size: .95rem; display: flex; align-items: center; gap: 8px; margin: 0; }
      .kia-dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; display: inline-block; }
      .kia-dot.off { background: #ef4444; }
      .kia-head button {
        background: transparent; border: none; color: var(--text-2, #8fa0bd);
        cursor: pointer; padding: 4px; border-radius: 6px; display: flex;
      }
      .kia-head button:hover { background: var(--surface, #101626); color: var(--text, #e8eef8); }
      .kia-head svg { width: 18px; height: 18px; }
      .kia-body {
        flex: 1; overflow-y: auto; padding: 14px; display: flex;
        flex-direction: column; gap: 10px;
      }
      .kia-msg {
        max-width: 85%; padding: 10px 12px; border-radius: 12px;
        font-size: .88rem; line-height: 1.45; white-space: pre-wrap; word-break: break-word;
      }
      .kia-msg.user {
        align-self: flex-end; background: var(--accent, #4f8cff); color: #fff;
        border-bottom-right-radius: 4px;
      }
      .kia-msg.assistant {
        align-self: flex-start; background: var(--surface-2, #151c30);
        border: 1px solid var(--border, #1f2a44); border-bottom-left-radius: 4px;
      }
      .kia-msg.step {
        align-self: flex-start; background: transparent;
        border: 1px dashed var(--border, #1f2a44); color: var(--text-2, #8fa0bd);
        font-size: .78rem; padding: 4px 10px;
      }
      .kia-empty {
        text-align: center; color: var(--text-2, #8fa0bd); font-size: .85rem;
        padding: 30px 10px; line-height: 1.6;
      }
      .kia-empty button {
        margin-top: 12px; padding: 8px 16px; border-radius: 8px; border: none;
        background: var(--accent, #4f8cff); color: #fff; cursor: pointer;
        font: inherit; font-size: .85rem;
      }
      .kia-compose {
        border-top: 1px solid var(--border, #1f2a44);
        background: var(--surface-2, #151c30);
        padding: 10px; display: flex; flex-direction: column; gap: 6px;
      }
      .kia-compose textarea {
        flex: 1; resize: none; min-height: 38px; max-height: 120px;
        padding: 9px 12px; border-radius: 10px;
        background: var(--bg-1, #0a0e1a); border: 1px solid var(--border, #1f2a44);
        color: var(--text, #e8eef8); font: inherit; font-size: .88rem; outline: none;
      }
      .kia-compose textarea:focus { border-color: var(--accent, #4f8cff); }
      .kia-compose-row { display: flex; gap: 8px; align-items: flex-end; }
      .kia-send {
        width: 40px; height: 40px; border-radius: 10px; border: none;
        background: var(--accent, #4f8cff); color: #fff; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
      }
      .kia-send:disabled { opacity: .5; cursor: not-allowed; }
      .kia-send svg { width: 18px; height: 18px; }
      .kia-file-chip {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 4px 8px; border-radius: 8px;
        background: rgba(79,140,255,.15); color: var(--accent-2, #7aa8ff);
        font-size: .75rem; align-self: flex-start;
      }
      .kia-file-chip button {
        background: none; border: none; color: inherit; cursor: pointer; padding: 0;
      }
      .kia-foot {
        padding: 6px 12px; border-top: 1px solid var(--border, #1f2a44);
        font-size: .7rem; color: var(--text-2, #8fa0bd);
        display: flex; justify-content: space-between;
      }
    `;
    const style = document.createElement("style");
    style.id = "kloewa-widget-ia-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ---------- UI ----------
  function criarUi() {
    if (document.getElementById("kiaFab")) return; // 🔧 evita duplicar
    injetarCss();

    // 🔧 FAB com handler direto no addEventListener (mais confiável que onclick)
    const fab = el("button", { id: "kiaFab", title: "IA Kloewa", type: "button" });
    fab.innerHTML = IC.chat;
    fab.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggle();
    });

    const panel = el("div", { id: "kiaPanel" });

    const closeBtn = el("button", { title: "Fechar", type: "button" });
    closeBtn.innerHTML = IC.close;
    closeBtn.addEventListener("click", (e) => { e.preventDefault(); fechar(); });

    const head = el("div", { class: "kia-head" }, [
      el("h3", {}, [el("span", { class: "kia-dot off", id: "kiaDot" }), "Gerenciamento do Workspace"]),
      closeBtn
    ]);

    const body = el("div", { class: "kia-body", id: "kiaBody" });

    const fileChip = el("div", { class: "kia-file-chip", id: "kiaFileChip", style: "display:none" }, [
      el("span", { id: "kiaFileName" }),
      el("button", { type: "button", onclick: () => {
        S.pendingFile = null;
        document.getElementById("kiaFileChip").style.display = "none";
      }}, "×")
    ]);

    const input = el("textarea", { id: "kiaInput", rows: "1", placeholder: "Pergunte algo sobre o seu workspace..." });
    const sendBtn = el("button", { class: "kia-send", id: "kiaSend", title: "Enviar", type: "button" });
    sendBtn.innerHTML = IC.send;

    const compose = el("div", { class: "kia-compose" }, [
      fileChip,
      el("div", { class: "kia-compose-row" }, [input, sendBtn])
    ]);

    const foot = el("div", { class: "kia-foot" }, [
      el("small", { id: "kiaUsage" }),
      el("small", { id: "kiaSteps" })
    ]);

    panel.append(head, body, compose, foot);
    document.body.append(fab, panel);

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(); }
    });
    sendBtn.addEventListener("click", (e) => { e.preventDefault(); enviar(); });

    return { fab, panel, body };
  }

  // ---------- Firebase ----------
  async function initFirebase() {
    try {
      const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js");
      const { getAuth, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js");
      const app = (getApps && getApps().length) ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
      S.auth = getAuth(app);
      S.fbReady = true;
      onAuthStateChanged(S.auth, (u) => {
        S.user = u;
        atualizarStatus();
        // 🔧 se o painel já estava aberto quando o login caiu, recarrega o fluxo
        if (u && S.aberto) abrirFluxoCompleto();
        // 🔧 se deslogou com painel aberto, redesenha o estado "não logado"
        if (!u && S.aberto) renderMensagens();
      });
    } catch (e) {
      console.warn("[widget-ia] firebase:", e && e.message);
      S.fbReady = true; // marca como "pronto" mesmo com falha, p/ não travar UI
      atualizarStatus();
    }
  }

  function atualizarStatus() {
    const dot = document.getElementById("kiaDot");
    if (!dot) return;
    const logado = !!(S.auth && S.auth.currentUser);
    dot.classList.toggle("off", !logado);
    dot.title = logado ? "Conectado" : "Não autenticado";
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
      clone.querySelectorAll("#kiaFab, #kiaPanel").forEach(e => e.remove());
      const txt = (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
      return txt.slice(0, MAX_PAGE_TEXT);
    } catch (e) { return ""; }
  }

  // ---------- Sync do chat fixo ----------
  async function sincronizarChat() {
    try {
      const tokenid = await token();
      const r = await fetch(`${API}/api/ia/workspace-chat?tokenid=${encodeURIComponent(tokenid)}`, {
        method: "POST",
        headers: JSON_H,
        body: JSON.stringify({ pageUrl: location.href, pageText: textoDaPagina() })
      });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d || !d.ok) return null;
      S.chatId = d.chatId;
      S.sincronizado = true;
      return d.chatId;
    } catch (e) { return null; }
  }

  // ---------- Renderização ----------
  function renderMensagens() {
    const box = document.getElementById("kiaBody");
    if (!box) return;
    box.replaceChildren();

    // 🔧 se não estiver logado, mostra CTA de login dentro do painel (em vez de abrir aba)
    const logado = !!(S.auth && S.auth.currentUser);
    if (!logado) {
      const btn = el("button", { type: "button" }, "Fazer login");
      btn.addEventListener("click", () => {
        window.open(LOGIN_URL, "_blank", "noopener,noreferrer");
      });
      box.appendChild(el("div", { class: "kia-empty" }, [
        el("strong", {}, "Você não está conectado"),
        el("br"),
        "Faça login na sua conta Kloewa para conversar com a IA.",
        el("br"),
        btn
      ]));
      return;
    }

    if (!S.messages.length) {
      box.appendChild(el("div", { class: "kia-empty" }, [
        el("strong", {}, "Kloewa IA"),
        el("br"),
        "Já sei do que trata esta página. Pergunte algo sobre o seu workspace."
      ]));
      return;
    }
    for (const m of S.messages) {
      const div = el("div", { class: "kia-msg " + (m.role === "user" ? "user" : "assistant") });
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
    const box = document.getElementById("kiaBody");
    if (!box) return;
    const d = el("div", { class: "kia-msg step" });
    d.textContent = "⏳ " + text;
    box.appendChild(d);
    box.scrollTop = box.scrollHeight;
  }

  // ---------- Ações ----------
  async function abrirFluxoCompleto() {
    if (!(S.auth && S.auth.currentUser)) return;
    await sincronizarChat();
    await carregarHistorico();
    carregarUso();
    renderMensagens();
  }

  // 🔧 abrir() NUNCA mais depende de login para mostrar o painel
  function abrir() {
    S.aberto = true;
    document.getElementById("kiaPanel").classList.add("open");
    atualizarStatus();
    renderMensagens(); // mostra estado atual (logado ou não) imediatamente
    if (S.auth && S.auth.currentUser) {
      abrirFluxoCompleto();
    }
  }

  function fechar() {
    S.aberto = false;
    document.getElementById("kiaPanel").classList.remove("open");
  }

  function toggle() {
    if (S.aberto) fechar(); else abrir();
  }

  async function carregarHistorico() {
    if (!S.chatId) return;
    try {
      const d = await apiGet(`/api/ia/chats/${encodeURIComponent(S.chatId)}`);
      const msgs = (d && d.chat && d.chat.messages) || d.messages || [];
      S.messages = msgs.map(m => ({ role: m.role, content: m.content, ts: m.ts }));
    } catch (e) {}
  }

  async function carregarUso() {
    try {
      const d = await apiGet("/api/ia/usage");
      const u = document.getElementById("kiaUsage");
      if (u) u.textContent = `Uso: ${d.usado}/${d.limite}`;
    } catch (e) {}
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && S.auth && S.auth.currentUser) sincronizarChat();
  });

  // ---------- Envio ----------
  async function enviar() {
    if (S.sending) return;
    const input = document.getElementById("kiaInput");
    const msg = input.value.trim();
    if (!msg && !S.pendingFile) return;

    if (!(S.auth && S.auth.currentUser)) {
      renderMensagens();
      return;
    }

    if (!S.sincronizado) await sincronizarChat();

    S.sending = true;
    document.getElementById("kiaSend").disabled = true;
    document.getElementById("kiaSteps").textContent = "Pensando...";

    const file = S.pendingFile;
    addMensagem("user", msg || (file ? `(arquivo: ${file.name})` : ""));
    input.value = "";
    S.pendingFile = null;
    const chip = document.getElementById("kiaFileChip");
    if (chip) chip.style.display = "none";

    const body = {
      chatId: S.chatId || undefined,
      message: msg,
      fileId: file && file.id || undefined,
      fileType: file && file.type || undefined,
      fileName: file && file.name || undefined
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
          msgDiv = el("div", { class: "kia-msg assistant" });
          document.getElementById("kiaBody").appendChild(msgDiv);
        }
        full += text;
        msgDiv.textContent = full;
        const box = document.getElementById("kiaBody");
        box.scrollTop = box.scrollHeight;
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
            if (ev === "chatId") S.chatId = obj.chatId;
            else if (ev === "step") addStep(obj.text);
            else if (ev === "delta") appendDelta(obj.text);
            else if (ev === "error") addMensagem("assistant", "Erro: " + obj.erro);
          } catch (e) {}
        }
      }
      if (full) S.messages.push({ role: "assistant", content: full, ts: Date.now() });
    } catch (e) {
      addMensagem("assistant", "Erro: " + e.message);
    } finally {
      S.sending = false;
      document.getElementById("kiaSend").disabled = false;
      document.getElementById("kiaSteps").textContent = "";
      carregarUso();
    }
  }

  // ---------- Inicialização ----------
  async function init() {
    criarUi();
    renderMensagens();   // 🔧 desenha estado inicial (não logado) antes mesmo do Firebase
    await initFirebase();
    atualizarStatus();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  // ---------- API pública ----------
  window.KloewaIAWidget = {
    abrir,
    fechar,
    toggle,
    getChatId: () => S.chatId
  };
})();