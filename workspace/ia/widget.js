// widget.js v4.1 — completo
// - Iframe SEM sandbox, com allow de storage-access/clipboard
// - Envia token do Firebase via postMessage (contorna bloqueio de storage do iframe mobile)
// - Botão X, layout reto/alinhado, fallback "Abrir em nova aba"
(function () {
  "use strict";

  const IA_URL = "https://kloewa.ooguy.com/workspace/ia/";

  const S = {
    aberto: false,
    iframe: null,
    host: null,
    pronto: false,
    chatId: null,
    listeners: new Set(),
    retryTimer: null
  };

  function notificar() {
    S.listeners.forEach(fn => { try { fn(); } catch {} });
  }

  function showToast(msg, type) {
    try {
      if (typeof window.showToast === "function") return window.showToast(msg, type);
      console.log("[Kloewa IA]", msg);
    } catch {}
  }

  function injetarCss() {
    if (document.getElementById("kloewa-widget-ia-css")) return;

    const css = `
      #kloewa-ia-host {
        position: fixed; z-index: 10002;
        right: 24px; bottom: 24px;
        width: 420px; height: 620px;
        max-width: calc(100vw - 32px);
        max-height: calc(100vh - 48px);
        border-radius: 16px; overflow: hidden;
        background: #0b1220; border: 1px solid #1f2a44;
        box-shadow: 0 18px 50px rgba(0, 0, 0, .55);
        display: none; opacity: 0;
        transform: translateY(8px) scale(.98);
        transform-origin: bottom right;
        transition: opacity .18s ease, transform .18s ease;
        pointer-events: none;
      }
      #kloewa-ia-host.open {
        display: flex; flex-direction: column;
        opacity: 1; transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      #kloewa-ia-bar {
        flex: 0 0 auto; height: 44px;
        display: flex; align-items: center; justify-content: space-between;
        padding: 0 8px 0 14px;
        background: #0f1729; border-bottom: 1px solid #1f2a44;
        color: #e8eef8;
        font: 600 13px/1 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif;
        letter-spacing: .2px; user-select: none;
      }
      #kloewa-ia-bar .ttl { display: flex; align-items: center; gap: 8px; }
      #kloewa-ia-bar .dot {
        width: 8px; height: 8px; border-radius: 50%;
        background: #4f8cff; box-shadow: 0 0 8px #4f8cff;
      }
      #kloewa-ia-actions { display: flex; align-items: center; gap: 4px; }
      .kloewa-ia-btn {
        width: 34px; height: 34px; border: 0; border-radius: 10px;
        background: transparent; color: #8fa0bd; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center;
        transition: background .15s ease, color .15s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .kloewa-ia-btn:hover, .kloewa-ia-btn:focus-visible {
        background: rgba(79, 140, 255, .14); color: #7aa8ff; outline: none;
      }
      #kloewa-ia-close:hover, #kloewa-ia-close:focus-visible {
        background: rgba(239, 68, 68, .14); color: #ef4444;
      }
      .kloewa-ia-btn svg {
        width: 18px; height: 18px; stroke: currentColor; fill: none;
        stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round;
      }

      #kloewa-ia-body {
        flex: 1 1 auto; min-height: 0;
        background: #0b1220; display: flex; position: relative;
      }
      #kloewa-ia-body iframe {
        width: 100%; height: 100%; border: 0;
        display: block; background: #0b1220;
      }
      #kloewa-ia-fallback {
        display: none; position: absolute; inset: 0;
        background: #0b1220; color: #e8eef8; padding: 24px;
        flex-direction: column; gap: 12px; align-items: center; justify-content: center;
        text-align: center;
        font: 14px/1.5 'Segoe UI', system-ui, sans-serif;
      }
      #kloewa-ia-fallback.show { display: flex; }
      #kloewa-ia-fallback p { margin: 0; color: #8fa0bd; }
      #kloewa-ia-fallback a {
        display: inline-flex; align-items: center; justify-content: center;
        padding: 10px 18px; border-radius: 10px;
        border: 1px solid #4f8cff; background: #4f8cff; color: #fff;
        font: 600 14px/1 inherit; text-decoration: none; cursor: pointer;
      }
      #kloewa-ia-fallback a:hover { background: #7aa8ff; }

      @media (max-width: 768px) {
        #kloewa-ia-host {
          left: 0; right: 0; bottom: 0;
          width: 100%; max-width: 100%;
          height: min(82vh, 720px);
          max-height: calc(100dvh - env(safe-area-inset-top, 0px) - 12px);
          border-radius: 16px 16px 0 0;
          border-left: 0; border-right: 0; border-bottom: 0;
          transform-origin: bottom center;
          padding-bottom: env(safe-area-inset-bottom, 0px);
          box-sizing: border-box;
        }
        #kloewa-ia-bar { height: 48px; padding-left: 16px; font-size: 14px; }
        .kloewa-ia-btn { width: 40px; height: 40px; }
      }

      [data-theme="light"] #kloewa-ia-host {
        background: #ffffff; border-color: #dbe3f0;
        box-shadow: 0 18px 50px rgba(0, 0, 0, .18);
      }
      [data-theme="light"] #kloewa-ia-bar {
        background: #f5f7fc; border-bottom-color: #dbe3f0; color: #101828;
      }
      [data-theme="light"] #kloewa-ia-bar .ttl { color: #101828; }
      [data-theme="light"] #kloewa-ia-body,
      [data-theme="light"] #kloewa-ia-body iframe,
      [data-theme="light"] #kloewa-ia-fallback { background: #ffffff; }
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

  async function obterToken() {
    try {
      if (typeof window.firebaseAuthToken === "function") return await window.firebaseAuthToken();
      if (typeof window.__kloewaToken === "function") return await window.__kloewaToken();
      if (window.auth && window.auth.currentUser) return await window.auth.currentUser.getIdToken(true);
      if (window.__auth && window.__auth.currentUser) return await window.__auth.currentUser.getIdToken(true);
    } catch (e) {
      console.warn("[Kloewa IA] Falha ao obter token:", e);
    }
    return null;
  }

  function criarIframe() {
    if (S.iframe) return S.iframe;
    injetarCss();

    S.host = document.createElement("div");
    S.host.id = "kloewa-ia-host";
    S.host.setAttribute("role", "dialog");
    S.host.setAttribute("aria-label", "IA Kloewa");
    S.host.setAttribute("aria-hidden", "true");
    document.body.appendChild(S.host);

    const bar = document.createElement("div");
    bar.id = "kloewa-ia-bar";

    const ttl = document.createElement("div");
    ttl.className = "ttl";
    ttl.innerHTML = `<span class="dot"></span><span>IA Kloewa</span>`;

    const actions = document.createElement("div");
    actions.id = "kloewa-ia-actions";

    const btnOpen = document.createElement("button");
    btnOpen.type = "button";
    btnOpen.className = "kloewa-ia-btn";
    btnOpen.title = "Abrir em nova aba";
    btnOpen.setAttribute("aria-label", "Abrir em nova aba");
    btnOpen.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>`;
    btnOpen.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      window.open(IA_URL, "_blank", "noopener");
    });

    const btnClose = document.createElement("button");
    btnClose.id = "kloewa-ia-close";
    btnClose.type = "button";
    btnClose.className = "kloewa-ia-btn";
    btnClose.setAttribute("aria-label", "Fechar IA");
    btnClose.title = "Fechar";
    btnClose.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>`;
    btnClose.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      fechar();
    });

    actions.append(btnOpen, btnClose);
    bar.append(ttl, actions);

    const body = document.createElement("div");
    body.id = "kloewa-ia-body";

    S.iframe = document.createElement("iframe");
    S.iframe.id = "kloewa-ia-frame";
    S.iframe.title = "IA Kloewa";
    S.iframe.src = IA_URL;
    // ⭐ SEM sandbox: permite storage, cookies, scripts, forms, popups, tudo
    // ⭐ allow explícito para armazenamento e clipboard (mobile)
    S.iframe.setAttribute("allow",
      "clipboard-read; clipboard-write; autoplay; storage-access; " +
      "encrypted-media; fullscreen; picture-in-picture; sync-xhr"
    );
    S.iframe.setAttribute("referrerpolicy", "origin");
    // ⭐ Atributos de privacidade que liberam cookies/storage no iframe
    S.iframe.setAttribute("credentialless", "");
    body.appendChild(S.iframe);

    const fallback = document.createElement("div");
    fallback.id = "kloewa-ia-fallback";
    fallback.innerHTML = `
      <p>Não foi possível carregar a IA aqui.</p>
      <a href="${IA_URL}" target="_blank" rel="noopener">Abrir em nova aba</a>
    `;
    body.appendChild(fallback);

    S.host.append(bar, body);

    let carregou = false;
    S.iframe.addEventListener("load", () => { carregou = true; });
    S.retryTimer = setTimeout(() => {
      if (!carregou) fallback.classList.add("show");
    }, 8000);

    window.addEventListener("message", async (ev) => {
      if (!S.iframe || ev.source !== S.iframe.contentWindow) return;
      const d = ev.data;
      if (!d || typeof d !== "object") return;

      if (d.type === "kloewa-ia-ready") {
        S.pronto = true;
        fallback.classList.remove("show");
        const tokenid = await obterToken();
        enviarContexto(tokenid);
      }
      if (d.type === "kloewa-ia-token-request") {
        const tokenid = await obterToken();
        if (tokenid && S.iframe.contentWindow) {
          S.iframe.contentWindow.postMessage({
            type: "kloewa-ia-token",
            tokenid
          }, "*");
        }
      }
      if (d.type === "kloewa-ia-chatId") S.chatId = d.chatId;
      if (d.type === "kloewa-ia-close") fechar();
      if (d.type === "kloewa-ia-need-login") {
        showToast("Sessão expirada. Recarregando...", "error");
        setTimeout(() => location.reload(), 1200);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && S.aberto) { e.preventDefault(); fechar(); }
    });

    return S.iframe;
  }

  async function enviarContexto(tokenidPassado) {
    if (!S.iframe || !S.iframe.contentWindow) return;
    const tokenid = tokenidPassado || await obterToken();
    S.iframe.contentWindow.postMessage({
      type: "kloewa-ia-context",
      context: "workspace",
      metadata: metadadosWorkspace(),
      ...(tokenid ? { tokenid } : {})
    }, "*");
  }

  function abrir() {
    criarIframe();
    S.host.classList.add("open");
    S.host.setAttribute("aria-hidden", "false");
    S.aberto = true;
    notificar();
    if (S.pronto) enviarContexto();
    const btn = document.getElementById("kloewa-ia-close");
    if (btn) setTimeout(() => btn.focus(), 50);
  }

  function fechar() {
    if (S.host) {
      S.host.classList.remove("open");
      S.host.setAttribute("aria-hidden", "true");
    }
    S.aberto = false;
    notificar();
  }

  function toggle() { S.aberto ? fechar() : abrir(); }

  window.KloewaIAWidget = {
    abrir, fechar, toggle,
    getChatId: () => S.chatId,
    atualizarContexto: enviarContexto
  };

  window.addEventListener("kloewa-workspace-updated", () => {
    if (S.aberto && S.pronto) enviarContexto();
  });
})();