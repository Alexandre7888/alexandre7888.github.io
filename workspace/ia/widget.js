(function () {
  "use strict";
  if (window.__KLOEWA_IA_WIDGET_LOADED__) return;
  window.__KLOEWA_IA_WIDGET_LOADED__ = true;

  // ---------------------------------------------------------
  // Configuração
  // ---------------------------------------------------------
  const WORKER_URL = window.WORKER_URL || "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";
  const IA_PAGE_URL = "https://kloewa.ooguy.com/workspace/ia/";
  const LOGIN_URL = "https://kloewa.ooguy.com/auth.html";
  const MAX_PAGE_TEXT = 8000; // mesmo limite aceito pelo worker (MAX_PAGE_CONTEXT)

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo",
    authDomain: "html-15e80.firebaseapp.com",
    databaseURL: "https://html-15e80-default-rtdb.firebaseio.com",
    projectId: "html-15e80",
    storageBucket: "html-15e80.firebasestorage.app",
    messagingSenderId: "1068148640439",
    appId: "1:1068148640439:web:1ac651348e624f6be41b32"
  };

  // ---------------------------------------------------------
  // Estilos
  // ---------------------------------------------------------
  const style = document.createElement("style");
  style.textContent = `
    .kiw-btn {
      position: fixed; right: 16px; bottom: 16px; z-index: 2147483000;
      border-radius: 999px; padding: 12px 18px; border: 1px solid rgba(79,140,255,.35);
      background: #111722; color: #fff; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      font-size: 14px; font-weight: 600; box-shadow: 0 8px 24px rgba(0,0,0,.25); cursor: pointer;
      display: flex; align-items: center; gap: 8px;
    }
    .kiw-btn:active { transform: translateY(1px); }
    .kiw-btn svg { width: 18px; height: 18px; stroke: #4f8cff; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .kiw-btn .kiw-dot {
      width: 8px; height: 8px; border-radius: 50%; background: #22c55e; flex-shrink: 0;
      box-shadow: 0 0 0 2px rgba(34,197,94,.25);
    }
    .kiw-frame-wrap {
      position: fixed; right: 16px; bottom: 76px; width: min(94vw, 400px); height: min(82vh, 640px);
      border-radius: 18px; overflow: hidden; z-index: 2147483000;
      box-shadow: 0 20px 60px rgba(0,0,0,.35); display: none; background: #0a0e1a;
      border: 1px solid rgba(79,140,255,.25);
    }
    .kiw-frame-wrap.open { display: block; }
    .kiw-frame-wrap iframe { width: 100%; height: 100%; border: none; }
    .kiw-loading {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      color: #8fa0bd; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; font-size: 13px;
      background: #0a0e1a;
    }
    @media (max-width: 480px) {
      .kiw-frame-wrap { right: 8px; left: 8px; width: auto; bottom: 72px; }
      .kiw-btn { right: 12px; bottom: 12px; }
    }
  `;
  document.head.appendChild(style);

  // ---------------------------------------------------------
  // Botão flutuante
  // ---------------------------------------------------------
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "kiw-btn";
  btn.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' +
    '<span class="kiw-dot" style="display:none"></span>' +
    '<span class="kiw-label">Gerenciar Workspace</span>';
  document.body.appendChild(btn);

  const frameWrap = document.createElement("div");
  frameWrap.className = "kiw-frame-wrap";
  frameWrap.innerHTML = '<div class="kiw-loading">Carregando IA...</div>';
  document.body.appendChild(frameWrap);

  const state = { open: false, chatId: null, iframe: null, uid: null, idToken: null };

  function toggle() {
    if (!state.uid) {
      // Sem login: manda para a tela de entrar, igual ao restante do app
      window.open(LOGIN_URL, "_blank", "noopener,noreferrer");
      return;
    }
    state.open = !state.open;
    frameWrap.classList.toggle("open", state.open);
    if (state.open) montarIframeSeNecessario();
  }
  btn.addEventListener("click", toggle);

  // ---------------------------------------------------------
  // Texto da página (contexto enviado para a IA)
  // ---------------------------------------------------------
  function textoDaPagina() {
    try {
      // Evita capturar o próprio widget (botão/iframe) dentro do texto enviado
      const clone = document.body.cloneNode(true);
      clone.querySelectorAll(".kiw-btn, .kiw-frame-wrap").forEach(el => el.remove());
      const txt = (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
      return txt.slice(0, MAX_PAGE_TEXT);
    } catch (e) {
      return "";
    }
  }

  // ---------------------------------------------------------
  // Cria/obtém o chat fixo "Gerenciamento do Workspace" e manda o texto da página
  // ---------------------------------------------------------
  async function sincronizarChat() {
    if (!state.idToken) return null;
    try {
      const r = await fetch(
        `${WORKER_URL}/api/ia/workspace-chat?tokenid=${encodeURIComponent(state.idToken)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pageUrl: location.href, pageText: textoDaPagina() })
        }
      );
      const data = await r.json().catch(() => null);
      if (!r.ok || !data || !data.ok) return null;
      return data.chatId;
    } catch (e) {
      return null;
    }
  }

  function montarIframeSeNecessario() {
    if (state.iframe || !state.chatId) return;
    frameWrap.innerHTML = "";
    const iframe = document.createElement("iframe");
    iframe.src = IA_PAGE_URL + "#" + encodeURIComponent(state.chatId);
    iframe.title = "IA da Kloewa — Gerenciamento do Workspace";
    iframe.allow = "clipboard-write";
    frameWrap.appendChild(iframe);
    state.iframe = iframe;
  }

  async function iniciar() {
    const chatId = await sincronizarChat();
    if (chatId) {
      state.chatId = chatId;
      btn.querySelector(".kiw-dot").style.display = "block";
      if (state.open) montarIframeSeNecessario();
    }
  }

  // Reenvia o texto da página (e mantém a IA sincronizada) quando a aba volta a ficar visível
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.uid) sincronizarChat();
  });

  // ---------------------------------------------------------
  // Login (Firebase) — mesmo projeto usado no resto da Kloewa
  // ---------------------------------------------------------
  (async function initFirebase() {
    try {
      const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
      const { getAuth, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
      const app = getApps && getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
      const auth = getAuth(app);

      onAuthStateChanged(auth, async (user) => {
        if (!user) {
          state.uid = null;
          state.idToken = null;
          btn.querySelector(".kiw-label").textContent = "Entrar na IA";
          btn.querySelector(".kiw-dot").style.display = "none";
          return;
        }
        state.uid = user.uid;
        try {
          state.idToken = await user.getIdToken();
        } catch (e) {
          state.idToken = null;
        }
        btn.querySelector(".kiw-label").textContent = "Gerenciar Workspace";
        iniciar();
      });
    } catch (e) {
      console.warn("[KloewaIAWidget] Firebase não inicializado:", e && e.message);
    }
  })();

  // ---------------------------------------------------------
  // API pública mínima (uso interno — não documentado para terceiros)
  // ---------------------------------------------------------
  window.KloewaIAWidget = {
    abrir: () => { if (!state.open) toggle(); },
    fechar: () => { if (state.open) toggle(); },
    toggle,
    getChatId: () => state.chatId,
    // Força reenviar o texto da página agora (útil em SPAs que trocam de conteúdo sem recarregar)
    atualizarContexto: () => sincronizarChat()
  };
})();
