// widget.js — incorpora o chat /workspace/ia/ dentro do Workspace
// Expõe window.KloewaIAWidget.{abrir, fechar, toggle, getChatId}
// NÃO cria chat próprio: usa o mesmo chat da IA, só injeta metadados do Workspace.
(function () {
  "use strict";

  const IA_URL = "https://kloewa.ooguy.com/workspace/ia/";
  const LOGIN_URL = "https://kloewa.ooguy.com/";

  const S = {
    aberto: false,
    iframe: null,
    host: null,
    pronto: false,
    chatId: null,
    listeners: new Set()
  };

  function notificar() { S.listeners.forEach(fn => { try { fn(); } catch {} }); }

  function injetarCss() {
    if (document.getElementById("kloewa-widget-ia-css")) return;
    const css = `
      #kloewa-ia-host {
        position: fixed; bottom: 24px; right: 24px; z-index: 10002;
        width: 420px; height: 620px;
        max-width: calc(100vw - 24px);
        max-height: calc(100vh - 120px);
        border-radius: 16px; overflow: hidden;
        box-shadow: 0 16px 48px rgba(0,0,0,.6);
        background: #101626; border: 1px solid #1f2a44;
        display: none;
      }
      #kloewa-ia-host.open { display: block; }
      #kloewa-ia-host iframe { width: 100%; height: 100%; border: 0; display: block; }
    `;
    const st = document.createElement("style");
    st.id = "kloewa-widget-ia-css";
    st.textContent = css;
    document.head.appendChild(st);
  }

  function metadadosWorkspace() {
    try {
      const ws = window.__workspaceState || {};
      return {
        folder: ws.folder || "root",
        files: Array.isArray(ws.files) ? ws.files.map(f => ({
          id: f.id, name: f.name, type: f.type || f.mimeType || "", size: f.size || 0
        })) : [],
        folders: Array.isArray(ws.folders) ? ws.folders.map(f => ({
          id: f.id || f.key, name: f.name, key: f.key || f.id
        })) : []
      };
    } catch { return { folder: "root", files: [], folders: [] }; }
  }

  function criarIframe() {
    if (S.iframe) return S.iframe;
    injetarCss();

    S.host = document.createElement("div");
    S.host.id = "kloewa-ia-host";
    document.body.appendChild(S.host);

    S.iframe = document.createElement("iframe");
    S.iframe.id = "kloewa-ia-frame";
    S.iframe.title = "IA Kloewa";
    S.iframe.src = IA_URL;
    S.iframe.setAttribute("allow", "clipboard-read; clipboard-write");
    S.host.appendChild(S.iframe);

    // escuta mensagens do iframe (chatId, pronto, etc.)
    window.addEventListener("message", (ev) => {
      if (!S.iframe || ev.source !== S.iframe.contentWindow) return;
      const d = ev.data;
      if (!d || typeof d !== "object") return;
      if (d.type === "kloewa-ia-ready") {
        S.pronto = true;
        enviarContexto();
      }
      if (d.type === "kloewa-ia-chatId") S.chatId = d.chatId;
      if (d.type === "kloewa-ia-close") fechar();
    });

    return S.iframe;
  }

  function enviarContexto() {
    if (!S.iframe || !S.iframe.contentWindow) return;
    S.iframe.contentWindow.postMessage({
      type: "kloewa-ia-context",
      context: "workspace",
      metadata: metadadosWorkspace()
    }, "*");
  }

  function abrir() {
    criarIframe();
    S.host.classList.add("open");
    S.aberto = true;
    notificar();
    // se já estiver pronto, atualiza o contexto (pode ter mudado de pasta)
    if (S.pronto) enviarContexto();
  }

  function fechar() {
    if (S.host) S.host.classList.remove("open");
    S.aberto = false;
    notificar();
  }

  function toggle() { S.aberto ? fechar() : abrir(); }

  window.KloewaIAWidget = {
    abrir, fechar, toggle,
    getChatId: () => S.chatId,
    atualizarContexto: enviarContexto
  };

  // 🔧 observa mudanças no Workspace pra atualizar o contexto automaticamente
  window.addEventListener("kloewa-workspace-updated", () => {
    if (S.aberto && S.pronto) enviarContexto();
  });
})();