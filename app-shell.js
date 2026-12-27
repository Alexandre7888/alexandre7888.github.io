// app-shell.js v4.14.0 — completo, sem placeholders
(function () {
  "use strict";

  const WORKER_URL = window.WORKER_URL || "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";
  const LOGIN_URL = "https://kloewa.ooguy.com/auth.html";

  // ⭐ Guarda global contra dupla montagem
  if (window.__APP_SHELL_MOUNTED__) {
    console.warn("[AppShell] Já montado, ignorando segunda inicialização.");
    return;
  }

  const STYLES = `
    /* =========================================
       GAVETAS LATERAIS (Desktop)
       ========================================= */
    .app-shell-tab-left, .app-shell-tab-right {
      position: fixed; top: 50%; transform: translateY(-50%); width: 260px;
      background: rgba(10, 15, 28, 0.95); backdrop-filter: blur(20px);
      border: 1px solid #1f2a44; padding: 20px 12px; z-index: 2000;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      display: flex; flex-direction: column; box-shadow: 0 0 30px rgba(0, 0, 0, 0.5);
      box-sizing: border-box;
    }
    .app-shell-tab-left { left: 0; transform: translateY(-50%) translateX(-100%); border-left: none; border-radius: 0 16px 16px 0; }
    .app-shell-tab-left::after { content: '>'; position: absolute; right: -28px; top: 50%; transform: translateY(-50%); width: 28px; height: 60px; background: rgba(10, 15, 28, 0.95); border: 1px solid #1f2a44; border-left: none; border-radius: 0 12px 12px 0; display: flex; align-items: center; justify-content: center; color: #4f8cff; font-weight: 900; font-size: 14px; cursor: pointer; }
    .app-shell-tab-right { right: 0; transform: translateY(-50%) translateX(100%); border-right: none; border-radius: 16px 0 0 16px; align-items: center; }
    .app-shell-tab-right::before { content: '<'; position: absolute; left: -28px; top: 50%; transform: translateY(-50%); width: 28px; height: 60px; background: rgba(10, 15, 28, 0.95); border: 1px solid #1f2a44; border-right: none; border-radius: 12px 0 0 12px; display: flex; align-items: center; justify-content: center; color: #4f8cff; font-weight: 900; font-size: 14px; cursor: pointer; }
    @media (hover: hover) {
      .app-shell-tab-left:hover { transform: translateY(-50%) translateX(0); }
      .app-shell-tab-right:hover { transform: translateY(-50%) translateX(0); }
    }

    .app-shell-menu-header { border-bottom: 1px solid #1f2a44; padding-bottom: 12px; margin-bottom: 12px; text-align: center; }
    .app-shell-menu-header h2 { color: #e8eef8; font-size: 1.2rem; font-weight: 700; margin: 0; }
    .app-shell-menu-header p { color: #8fa0bd; font-size: 0.7rem; letter-spacing: 1px; margin: 4px 0 0; }
    .app-shell-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 16px; border-radius: 12px; background: transparent; border: none; color: #e8eef8; font-size: 0.95rem; font-weight: 500; cursor: pointer; text-align: left; font-family: inherit; }
    .app-shell-item:hover { background: rgba(79, 140, 255, 0.1); }
    .app-shell-item.active { background: rgba(79, 140, 255, 0.15); border-left: 3px solid #4f8cff; }
    .app-shell-item .icon { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .app-shell-item .icon svg { width: 20px; height: 20px; stroke: #4f8cff; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .app-shell-item .label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .app-shell-themes { display: flex; gap: 6px; margin-top: auto; padding-top: 16px; border-top: 1px solid #1f2a44; }

    .app-theme-btn {
      flex: 1; min-width: 0; height: 38px; padding: 0 6px; border-radius: 8px;
      background: rgba(255,255,255,0.05); border: 1px solid transparent; color: #8fa0bd;
      cursor: pointer; font-size: 0.72rem; font-weight: 600; white-space: nowrap;
      display: flex; align-items: center; justify-content: center; gap: 5px;
      font-family: inherit;
    }
    .app-theme-btn svg {
      width: 16px; height: 16px; min-width: 16px; max-width: 16px; max-height: 16px; flex-shrink: 0;
      stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
    }
    .app-theme-btn:hover { background: rgba(79, 140, 255, 0.15); color: #e8eef8; }
    .app-theme-btn.active { background: #4f8cff; color: #fff; border-color: #4f8cff; }

    .app-shell-profile-avatar { width: 80px; height: 80px; border-radius: 50%; background: linear-gradient(135deg, #4f8cff, #7aa8ff); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: bold; font-size: 32px; margin-bottom: 12px; overflow: hidden; border: 3px solid #1f2a44; flex-shrink: 0; }
    .app-shell-profile-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .app-shell-profile-name { color: #e8eef8; font-size: 1.1rem; font-weight: 600; text-align: center; margin-bottom: 4px; }
    .app-shell-profile-email { color: #8fa0bd; font-size: 0.8rem; text-align: center; margin-bottom: 20px; word-break: break-all; }

    .app-shell-btn-logout { width: 100%; max-width: 200px; padding: 10px; background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 12px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 0.9rem; font-family: inherit; }
    .app-shell-btn-logout:hover { background: rgba(239, 68, 68, 0.2); }
    .app-shell-btn-logout svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .app-shell-btn-logout.is-login { background: rgba(79, 140, 255, 0.12); color: #4f8cff; border-color: rgba(79, 140, 255, 0.3); }
    .app-shell-btn-logout.is-login:hover { background: rgba(79, 140, 255, 0.22); }

    .app-shell-modal-link {
      width: 100%; padding: 12px 16px; margin-top: 4px;
      background: rgba(79, 140, 255, 0.1); color: #e8eef8;
      border: 1px solid rgba(79, 140, 255, 0.25); border-radius: 12px;
      font-weight: 600; font-size: 0.95rem; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 10px;
      font-family: inherit;
    }
    .app-shell-modal-link:hover { background: rgba(79, 140, 255, 0.18); }
    .app-shell-modal-link.active { border-color: #4f8cff; background: rgba(79, 140, 255, 0.2); }
    .app-shell-modal-link svg { width: 20px; height: 20px; stroke: #4f8cff; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

    .app-shell-spinner { width: 24px; height: 24px; border: 3px solid rgba(255, 255, 255, 0.25); border-top-color: #fff; border-radius: 50%; animation: appShellSpin 0.8s linear infinite; }
    @keyframes appShellSpin { to { transform: rotate(360deg); } }

    /* =========================================
       BARRA INFERIOR FLUTUANTE (Apenas Mobile)
       ========================================= */
    .app-shell-mobile-nav {
      display: none; position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
      width: calc(100% - 48px); max-width: 380px; background: rgba(10, 15, 28, 0.85);
      backdrop-filter: blur(24px); border: 1px solid rgba(79, 140, 255, 0.3);
      border-radius: 40px; padding: 10px 16px; z-index: 2000;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6), 0 0 15px rgba(79, 140, 255, 0.15);
      justify-content: space-between; align-items: center;
      box-sizing: border-box;
    }

    .mobile-nav-btn {
      background: transparent; border: none; padding: 8px;
      color: #8fa0bd; cursor: pointer; display: flex;
      align-items: center; justify-content: center; transition: 0.2s;
      border-radius: 50%;
    }
    .mobile-nav-btn.active { color: #4f8cff; background: rgba(79, 140, 255, 0.1); }
    .mobile-nav-btn svg { width: 24px; height: 24px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

    .mobile-nav-btn:focus, .mobile-nav-btn:active, .mobile-nav-btn:focus-visible,
    #mobileMoreBtn:focus, #mobileMoreBtn:active,
    .fab-moved:focus, .fab-moved:active {
      outline: none !important;
      box-shadow: none !important;
      -webkit-tap-highlight-color: transparent;
    }

    .fab-moved {
      position: static !important;
      transform: none !important;
      width: 40px !important; height: 40px !important;
      box-shadow: none !important;
      background: rgba(79, 140, 255, 0.2) !important;
      border: 1px solid rgba(79, 140, 255, 0.4) !important;
      border-radius: 50% !important;
      margin: 0 !important;
      display: flex !important; align-items: center !important; justify-content: center !important;
      color: #4f8cff !important;
    }
    .fab-moved svg { width: 20px !important; height: 20px !important; stroke: currentColor !important; }

    .app-shell-mobile-backdrop {
      display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.6);
      z-index: 2000; backdrop-filter: blur(4px);
    }
    .app-shell-mobile-backdrop.open { display: block; }

    .app-shell-mobile-modal {
      display: none; position: fixed; bottom: 90px; left: 50%; transform: translateX(-50%);
      width: calc(100% - 48px); max-width: 380px;
      background: rgba(10, 15, 28, 0.95); backdrop-filter: blur(20px);
      border: 1px solid #1f2a44; border-radius: 24px; padding: 24px 20px;
      z-index: 2001; flex-direction: column; align-items: center;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.8); animation: slideUp 0.3s ease;
      max-height: 70vh; overflow-y: auto;
      box-sizing: border-box;
    }
    @keyframes slideUp { from { opacity: 0; transform: translate(-50%, 20px); } to { opacity: 1; transform: translate(-50%, 0); } }
    .app-shell-mobile-modal.open { display: flex; }

    .app-shell-mobile-modal .app-shell-themes { width: 100%; justify-content: space-between; }
    .app-shell-mobile-modal .app-theme-btn { height: 50px; padding: 0; }
    .app-shell-mobile-modal .app-theme-btn svg {
      width: 24px; height: 24px; min-width: 24px; max-width: 24px; max-height: 24px;
    }

    /* =========================================
       POP-UP DE CONFIRMAÇÃO
       ========================================= */
    .app-shell-dialog-overlay {
      position: fixed; inset: 0; z-index: 3000;
      background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(6px);
      display: flex; align-items: center; justify-content: center; padding: 24px;
      opacity: 0; transition: opacity 0.2s ease;
    }
    .app-shell-dialog-overlay.show { opacity: 1; }

    .app-shell-dialog {
      width: 100%; max-width: 360px;
      background: rgba(10, 15, 28, 0.98); border: 1px solid #1f2a44; border-radius: 20px;
      padding: 28px 24px 20px; text-align: center;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8), 0 0 20px rgba(79, 140, 255, 0.12);
      transform: translateY(12px) scale(0.96); transition: transform 0.2s ease;
    }
    .app-shell-dialog-overlay.show .app-shell-dialog { transform: translateY(0) scale(1); }

    .app-shell-dialog-icon {
      width: 56px; height: 56px; margin: 0 auto 16px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      background: rgba(79, 140, 255, 0.12); color: #4f8cff;
    }
    .app-shell-dialog-icon.danger { background: rgba(239, 68, 68, 0.12); color: #ef4444; }
    .app-shell-dialog-icon svg { width: 26px; height: 26px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

    .app-shell-dialog h3 { color: #e8eef8; font-size: 1.15rem; font-weight: 700; margin: 0 0 8px; }
    .app-shell-dialog p { color: #8fa0bd; font-size: 0.9rem; line-height: 1.45; margin: 0 0 22px; }

    .app-shell-dialog-actions { display: flex; gap: 10px; }
    .app-shell-dialog-btn {
      flex: 1; padding: 12px 14px; border-radius: 12px; font-size: 0.92rem; font-weight: 600;
      cursor: pointer; border: 1px solid transparent; transition: 0.15s; font-family: inherit;
    }
    .app-shell-dialog-btn.cancel { background: rgba(255, 255, 255, 0.06); color: #e8eef8; border-color: #1f2a44; }
    .app-shell-dialog-btn.cancel:hover { background: rgba(255, 255, 255, 0.12); }
    .app-shell-dialog-btn.confirm { background: #4f8cff; color: #fff; }
    .app-shell-dialog-btn.confirm:hover { background: #3f7bef; }
    .app-shell-dialog-btn.confirm.danger { background: #ef4444; }
    .app-shell-dialog-btn.confirm.danger:hover { background: #dc3535; }
    .app-shell-dialog-btn:focus-visible { outline: 2px solid #4f8cff; outline-offset: 2px; }

    [data-theme="light"] .app-shell-dialog { background: rgba(255, 255, 255, 0.98); border-color: #dbe3f0; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25); }
    [data-theme="light"] .app-shell-dialog h3 { color: #101828; }
    [data-theme="light"] .app-shell-dialog p { color: #5b6b86; }
    [data-theme="light"] .app-shell-dialog-btn.cancel { background: #f1f4fa; color: #101828; border-color: #dbe3f0; }
    [data-theme="light"] .app-shell-dialog-btn.cancel:hover { background: #e6ebf5; }

    @media (max-width: 768px) {
      .app-shell-tab-left, .app-shell-tab-right { display: none !important; }
      .app-shell-mobile-nav { display: flex; }
      body { padding-bottom: 120px !important; }
    }
    @media (min-width: 769px) {
      .app-shell-mobile-nav, .app-shell-mobile-backdrop { display: none !important; }
      .app-shell-mobile-modal { display: none !important; }
    }
  `;

  const ICONS = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    dev:  '<svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>',
    out:  '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    login:'<svg viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>',
    dark: '<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>',
    light:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    sys:  '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    card: '<svg viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
    question: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>',
    ia: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>'
  };

  const ROUTES = {
    home: "/",
    developer: "/developer/",
    notifications: "/notificacoes",
    pay: "/pay",
    plano: "/assinaturas/",
    account: "/account",
    ia: "/workspace/ia/",
    workspace: "/workspace/"
  };
  const DETECT = {
    home: ["/", "/index.html", "/home"],
    developer: ["/developer", "/developer/", "/developer/index.html", "/dev"],
    notifications: ["/notificacoes", "/notificacoes/", "/notificacoes.html", "/notifications"],
    pay: ["/pay", "/pay.html"],
    plano: ["/assinaturas", "/assinaturas/", "/assinaturas/index.html"],
    account: ["/account", "/account/", "/account.html", "/conta", "/configuracoes"],
    ia: ["/workspace/ia", "/workspace/ia/", "/workspace/ia/index", "/workspace/ia/index.html"],
    workspace: ["/workspace", "/workspace/", "/workspace/index", "/workspace/index.html"]
  };

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo",
    authDomain: "auth.kloewa.ooguy.com",
    databaseURL: "https://html-15e80-default-rtdb.firebaseio.com",
    projectId: "html-15e80",
    storageBucket: "html-15e80.firebasestorage.app",
    messagingSenderId: "1068148640439",
    appId: "1:1068148640439:web:1ac651348e624f6be41b32"
  };

  function injectStyles() {
    if (document.getElementById("app-shell-styles")) return;
    const style = document.createElement("style");
    style.id = "app-shell-styles";
    style.textContent = STYLES;
    document.head.appendChild(style);
  }

  function getDeviceId() {
    let id = localStorage.getItem('kloewa_deviceId');
    if (!id) {
      id = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('kloewa_deviceId', id);
    }
    return id;
  }

  function detectDeviceName() {
    const ua = navigator.userAgent;
    return ua.includes("Windows") ? "Windows" : ua.includes("Mac") ? "Mac" : ua.includes("Android") ? "Android" : "Dispositivo";
  }

  function showConfirm(opts = {}) {
    const {
      title = "Tem certeza?",
      message = "",
      confirmText = "Confirmar",
      cancelText = "Cancelar",
      danger = false,
      icon = "question"
    } = opts;

    return new Promise((resolve) => {
      const previouslyFocused = document.activeElement;
      const overlay = document.createElement("div");
      overlay.className = "app-shell-dialog-overlay";
      overlay.innerHTML = `
        <div class="app-shell-dialog" role="dialog" aria-modal="true" aria-labelledby="appShellDialogTitle">
          <div class="app-shell-dialog-icon ${danger ? "danger" : ""}">${ICONS[icon] || ICONS.question}</div>
          <h3 id="appShellDialogTitle"></h3>
          <p></p>
          <div class="app-shell-dialog-actions">
            <button type="button" class="app-shell-dialog-btn cancel"></button>
            <button type="button" class="app-shell-dialog-btn confirm ${danger ? "danger" : ""}"></button>
          </div>
        </div>
      `;
      overlay.querySelector("h3").textContent = title;
      overlay.querySelector("p").textContent = message;
      const btnCancel = overlay.querySelector(".cancel");
      const btnConfirm = overlay.querySelector(".confirm");
      btnCancel.textContent = cancelText;
      btnConfirm.textContent = confirmText;
      if (!message) overlay.querySelector("p").style.display = "none";

      let closed = false;
      const close = (result) => {
        if (closed) return;
        closed = true;
        document.removeEventListener("keydown", onKey, true);
        overlay.classList.remove("show");
        setTimeout(() => {
          overlay.remove();
          try { if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus(); } catch (e) {}
        }, 200);
        resolve(result);
      };

      const onKey = (e) => {
        if (e.key === "Escape") { e.preventDefault(); close(false); }
        else if (e.key === "Enter" && document.activeElement !== btnCancel) { e.preventDefault(); close(true); }
        else if (e.key === "Tab") {
          e.preventDefault();
          (document.activeElement === btnConfirm ? btnCancel : btnConfirm).focus();
        }
      };

      btnCancel.addEventListener("click", () => close(false));
      btnConfirm.addEventListener("click", () => close(true));
      overlay.addEventListener("click", (e) => { if (e.target === overlay) close(false); });
      document.addEventListener("keydown", onKey, true);

      document.body.appendChild(overlay);
      requestAnimationFrame(() => {
        overlay.classList.add("show");
        btnConfirm.focus();
      });
    });
  }

  class AppShell {
    constructor(options = {}) {
      this.user = options.user || null;
      this.autoFirebase = options.autoFirebase !== false;
      this.requireLoginOnHome = options.requireLoginOnHome !== false;
      this._firebaseReady = false;
      this._auth = null;
      this.mounted = false;
      this.currentView = this._detectView();
    }

    static confirm(opts) { return showConfirm(opts); }

    _detectView() {
      const path = window.location.pathname.replace(/\/+$/, "") || "/";
      const ordem = ["home", "developer", "notifications", "pay", "account", "ia", "workspace"];
      for (const view of ordem) {
        const paths = DETECT[view] || [];
        for (const p of paths) { if (path === (p.replace(/\/+$/, "") || "/")) return view; }
      }
      return "home";
    }

    _navigateToView(view) {
      const atual = this._detectView();
      if (view === atual) return;
      // "Fazer um novo plano": abre a página de assinatura levando a
      // página atual em voltar=, para voltar para onde estava depois.
      if (view === "plano") {
        window.location.href = "/assinaturas/?voltar=" + encodeURIComponent(window.location.href);
        return;
      }
      window.location.href = ROUTES[view] || "/";
    }

    mount() {
      if (this.mounted) return this;
      this.mounted = true;
      window.__APP_SHELL_MOUNTED__ = true;

      this.currentView = this._detectView();

      injectStyles();
      this._renderLeftTab();
      this._renderRightTab();
      this._renderMobileNav();
      this._renderMobileModal();
      this._applyView(this.currentView);
      this._initThemeController();
      this._setupMobileFab();

      if (this.autoFirebase) this._initFirebaseAuth();
      return this;
    }

    _setupMobileFab() {
      const checkFab = setInterval(() => {
        const fab = document.getElementById('fabBtn');
        const nav = document.querySelector('.app-shell-mobile-nav');
        if (!fab || !nav) return;
        clearInterval(checkFab);

        const placeFab = () => {
          if (window.innerWidth <= 768) {
            fab.classList.add('fab-moved');
            if (!nav.contains(fab)) nav.appendChild(fab);
          } else {
            fab.classList.remove('fab-moved');
            if (fab.parentNode !== document.body) document.body.appendChild(fab);
          }
        };

        placeFab();
        window.addEventListener('resize', placeFab);
      }, 100);
    }

    _initThemeController() {
      const html = document.documentElement;
      const mq = window.matchMedia('(prefers-color-scheme: dark)');

      const applyTheme = (mode) => {
        let effective = mode === 'system' ? (mq.matches ? 'dark' : 'light') : mode;
        html.setAttribute('data-theme', effective);
        document.querySelectorAll('.app-theme-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.setTheme === mode);
        });
      };

      const setTheme = (mode) => {
        localStorage.setItem('kloewa-theme', mode);
        applyTheme(mode);
      };

      document.querySelectorAll('[data-set-theme]').forEach(btn => {
        btn.addEventListener('click', () => setTheme(btn.dataset.setTheme));
      });

      mq.addEventListener('change', () => {
        if (localStorage.getItem('kloewa-theme') === 'system') applyTheme('system');
      });

      applyTheme(localStorage.getItem('kloewa-theme') || 'dark');
    }

    async _initFirebaseAuth() {
      try {
        const appMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
        const authMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
        const { initializeApp, getApps, getApp } = appMod;
        const { getAuth, onAuthStateChanged } = authMod;

        let app;
        const apps = getApps();
        if (apps.length) app = getApp();
        else app = initializeApp(FIREBASE_CONFIG);

        const auth = getAuth(app);
        this._auth = auth;

        onAuthStateChanged(auth, async (user) => {
          if (!user) {
            this.setUser(null);
            this._redirectIfHomeLoggedOut();
            return;
          }
          this._showProfileLoading();
          const userData = await this._fetchFromWorker(user);
          if (userData) {
            this.setUser({ name: userData.displayName || userData.username, email: userData.email, photoUrl: userData.photoURL });
          } else {
            this.setUser({ name: user.displayName || user.email, email: user.email, photoUrl: user.photoURL });
          }
        });
      } catch (e) { console.warn("[AppShell] init:", e.message); }
    }

    async _fetchFromWorker(user) {
      try {
        const token = await user.getIdToken(true);
        const r = await fetch(`${WORKER_URL}/GetUserData?tokenid=${encodeURIComponent(token)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Device-Id": getDeviceId() },
          body: JSON.stringify({ device_id: getDeviceId(), device_name: detectDeviceName(), user_agent: navigator.userAgent })
        });
        const data = await r.json();
        return data.ok ? data.user : null;
      } catch (e) { return null; }
    }

    _redirectIfHomeLoggedOut() {
      if (!this.requireLoginOnHome) return;
      if (this.currentView !== "home") return;
      if (this._redirecting) return;
      this._redirecting = true;
      location.replace(LOGIN_URL);
    }

    async _handleAuthButton() {
      if (this.user) {
        const ok = await showConfirm({
          title: "Sair da conta?",
          message: "Você precisará fazer login novamente para acessar sua conta.",
          confirmText: "Sair",
          cancelText: "Cancelar",
          danger: true,
          icon: "out"
        });
        if (!ok) return;
        if (this._auth) {
          try { await this._auth.signOut(); } catch (e) { console.warn("[AppShell] signOut:", e.message); }
        }
        document.cookie = "firebaseToken=; Domain=.kloewa.ooguy.com; Path=/; Max-Age=0";
        location.href = LOGIN_URL;
      } else {
        const ok = await showConfirm({
          title: "Você deseja fazer login?",
          message: "Entre na sua conta para acessar todos os recursos.",
          confirmText: "Fazer login",
          cancelText: "Agora não",
          icon: "login"
        });
        if (ok) location.href = LOGIN_URL;
      }
    }

    _updateAuthButtons() {
      const loggedIn = !!this.user;
      document.querySelectorAll('.js-auth-btn').forEach(btn => {
        btn.classList.toggle('is-login', !loggedIn);
        const mobile = btn.dataset.mobile === "1";
        const label = loggedIn ? (mobile ? "Sair da conta" : "Sair") : "Entrar";
        btn.innerHTML = `${loggedIn ? ICONS.out : ICONS.login} ${label}`;
      });
    }

    _renderLeftTab() {
      const menu = document.createElement("aside");
      menu.className = "app-shell-tab-left";
      menu.id = "appShellMenu";
      menu.innerHTML = `
        <div class="app-shell-menu-header">
          <h2>kloewa</h2>
          <p>MENU</p>
        </div>
        <nav style="display:flex; flex-direction:column; gap:4px;">
          <button class="app-shell-item" data-view="home"><span class="icon">${ICONS.home}</span><span class="label">Home</span></button>
          <button class="app-shell-item" data-view="ia"><span class="icon">${ICONS.ia}</span><span class="label">IA Kloewa</span></button>
          <button class="app-shell-item" data-view="workspace"><span class="icon">${ICONS.folder}</span><span class="label">Workspace</span></button>
          <button class="app-shell-item" data-view="developer"><span class="icon">${ICONS.dev}</span><span class="label">Desenvolvedor</span></button>
          <button class="app-shell-item" data-view="notifications"><span class="icon">${ICONS.bell}</span><span class="label">Notificações</span></button>
          <button class="app-shell-item" data-view="pay"><span class="icon">${ICONS.card}</span><span class="label">Kloewa Pay</span></button>
          <button class="app-shell-item" data-view="plano"><span class="icon">${ICONS.card}</span><span class="label">Fazer um novo plano</span></button>
          <button class="app-shell-item" data-view="account"><span class="icon">${ICONS.settings}</span><span class="label">Configurações da conta</span></button>
        </nav>
        <div class="app-shell-themes">
          <button class="app-theme-btn" data-set-theme="dark">${ICONS.dark} Dark</button>
          <button class="app-theme-btn" data-set-theme="light">${ICONS.light} Light</button>
          <button class="app-theme-btn" data-set-theme="system">${ICONS.sys} Auto</button>
        </div>
      `;
      document.body.appendChild(menu);
      this._menu = menu;

      menu.querySelectorAll(".app-shell-item").forEach(item => {
        item.addEventListener("click", () => this._navigateToView(item.dataset.view));
      });
    }

    _renderRightTab() {
      const profile = document.createElement("aside");
      profile.className = "app-shell-tab-right";
      profile.id = "appShellProfile";
      profile.innerHTML = `
        <div class="app-shell-profile-avatar" id="appShellAvatar"><div class="app-shell-spinner"></div></div>
        <div class="app-shell-profile-name" id="appShellName">Carregando...</div>
        <div class="app-shell-profile-email" id="appShellEmail"></div>
        <button class="app-shell-btn-logout js-auth-btn" id="appShellBtnLogout">${ICONS.out} Sair</button>
      `;
      document.body.appendChild(profile);

      this._avatarEl = document.getElementById('appShellAvatar');
      this._nameEl = document.getElementById('appShellName');
      this._emailEl = document.getElementById('appShellEmail');

      document.getElementById('appShellBtnLogout').addEventListener('click', () => this._handleAuthButton());
    }

    _renderMobileNav() {
      const nav = document.createElement("nav");
      nav.className = "app-shell-mobile-nav";
      nav.innerHTML = `
        <button class="mobile-nav-btn" data-view="home">${ICONS.home}</button>
        <button class="mobile-nav-btn" data-view="developer">${ICONS.dev}</button>
        <button class="mobile-nav-btn" data-view="notifications">${ICONS.bell}</button>
        <button class="mobile-nav-btn" id="mobileMoreBtn">${ICONS.menu}</button>
      `;
      document.body.appendChild(nav);

      nav.querySelectorAll("[data-view]").forEach(btn => {
        btn.addEventListener('click', () => this._navigateToView(btn.dataset.view));
      });
    }

    _renderMobileModal() {
      const backdrop = document.createElement("div");
      backdrop.className = "app-shell-mobile-backdrop";
      backdrop.id = "appShellMobileBackdrop";
      document.body.appendChild(backdrop);

      const modal = document.createElement("div");
      modal.className = "app-shell-mobile-modal";
      modal.id = "appShellMobileModal";

      modal.innerHTML = `
        <div class="app-shell-profile-avatar" id="appShellAvatarMobile"><div class="app-shell-spinner"></div></div>
        <div class="app-shell-profile-name" id="appShellNameMobile">Carregando...</div>
        <div class="app-shell-profile-email" id="appShellEmailMobile"></div>

        <button class="app-shell-modal-link" id="appShellIaMobile" data-view="ia">${ICONS.ia} IA Kloewa</button>
        <button class="app-shell-modal-link" id="appShellWorkspaceMobile" data-view="workspace">${ICONS.folder} Workspace</button>
        <button class="app-shell-modal-link" id="appShellPayMobile" data-view="pay">${ICONS.card} Kloewa Pay</button>
        <button class="app-shell-modal-link" id="appShellPlanoMobile" data-view="plano">${ICONS.card} Fazer um novo plano</button>
        <button class="app-shell-modal-link" id="appShellAccountMobile" data-view="account">${ICONS.settings} Configurações da conta</button>

        <div class="app-shell-themes" style="margin-top:20px; border-top: 1px solid #1f2a44; padding-top: 16px;">
          <button class="app-theme-btn" data-set-theme="dark">${ICONS.dark}</button>
          <button class="app-theme-btn" data-set-theme="light">${ICONS.light}</button>
          <button class="app-theme-btn" data-set-theme="system">${ICONS.sys}</button>
        </div>

        <button class="app-shell-btn-logout js-auth-btn" data-mobile="1" id="appShellBtnLogoutMobile" style="margin-top:20px;">${ICONS.out} Sair da conta</button>
      `;
      document.body.appendChild(modal);

      const btnMore = document.getElementById('mobileMoreBtn');

      document.getElementById('appShellBtnLogoutMobile').addEventListener('click', () => this._handleAuthButton());
      document.getElementById('appShellIaMobile').addEventListener('click', () => this._navigateToView('ia'));
      document.getElementById('appShellWorkspaceMobile').addEventListener('click', () => this._navigateToView('workspace'));
      document.getElementById('appShellPayMobile').addEventListener('click', () => this._navigateToView('pay'));
      document.getElementById('appShellPlanoMobile').addEventListener('click', () => this._navigateToView('plano'));
      document.getElementById('appShellAccountMobile').addEventListener('click', () => this._navigateToView('account'));

      btnMore.addEventListener('click', () => {
        modal.classList.add('open');
        backdrop.classList.add('open');
      });

      backdrop.addEventListener('click', () => {
        modal.classList.remove('open');
        backdrop.classList.remove('open');
      });

      this._mobileAvatarEl = document.getElementById('appShellAvatarMobile');
      this._mobileNameEl = document.getElementById('appShellNameMobile');
      this._mobileEmailEl = document.getElementById('appShellEmailMobile');
    }

    _showProfileLoading() {
      if(this._avatarEl) this._avatarEl.innerHTML = `<div class="app-shell-spinner"></div>`;
      if(this._nameEl) this._nameEl.textContent = "Carregando...";
      if(this._mobileAvatarEl) this._mobileAvatarEl.innerHTML = `<div class="app-shell-spinner"></div>`;
      if(this._mobileNameEl) this._mobileNameEl.textContent = "Carregando...";
    }

    setUser(user) {
      this.user = user;

      const setElements = (avatarEl, nameEl, emailEl) => {
        if (!avatarEl) return;
        if (!user) {
          avatarEl.innerHTML = `<span>?</span>`;
          nameEl.textContent = "Visitante";
          emailEl.textContent = "Faça login";
          return;
        }
        avatarEl.innerHTML = user.photoUrl ? `<img src="${user.photoUrl}" alt="Avatar">` : `<span>${(user.name || "U").charAt(0).toUpperCase()}</span>`;
        nameEl.textContent = user.name || "Usuário";
        emailEl.textContent = user.email || "";
      };

      setElements(this._avatarEl, this._nameEl, this._emailEl);
      setElements(this._mobileAvatarEl, this._mobileNameEl, this._mobileEmailEl);
      this._updateAuthButtons();
    }

    _applyView(view) {
      if(this._menu) {
        this._menu.querySelectorAll(".app-shell-item").forEach(item => {
          item.classList.toggle("active", item.dataset.view === view);
        });
      }

      const mobileNav = document.querySelector('.app-shell-mobile-nav');
      if(mobileNav) {
        mobileNav.querySelectorAll("[data-view]").forEach(btn => {
          btn.classList.toggle("active", btn.dataset.view === view);
        });
      }

      const iaMobile = document.getElementById('appShellIaMobile');
      if (iaMobile) iaMobile.classList.toggle("active", view === "ia");

      const workspaceMobile = document.getElementById('appShellWorkspaceMobile');
      if (workspaceMobile) workspaceMobile.classList.toggle("active", view === "workspace");

      const payMobile = document.getElementById('appShellPayMobile');
      if (payMobile) payMobile.classList.toggle("active", view === "pay");

      const accountMobile = document.getElementById('appShellAccountMobile');
      if (accountMobile) accountMobile.classList.toggle("active", view === "account");
    }
  }

  window.AppShell = AppShell;
})();