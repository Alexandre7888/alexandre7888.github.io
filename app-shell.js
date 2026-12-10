// app-shell.js v4.9.0 - Kloewa Pay + Assinaturas + Configurações da conta (desktop e mobile)
(function () {
  "use strict";

  const WORKER_URL = window.WORKER_URL || "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";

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
    }
    .app-shell-tab-left { left: 0; transform: translateY(-50%) translateX(-100%); border-left: none; border-radius: 0 16px 16px 0; }
    .app-shell-tab-left::after { content: '>'; position: absolute; right: -28px; top: 50%; transform: translateY(-50%); width: 28px; height: 60px; background: rgba(10, 15, 28, 0.95); border: 1px solid #1f2a44; border-left: none; border-radius: 0 12px 12px 0; display: flex; align-items: center; justify-content: center; color: #4f8cff; font-weight: 900; font-size: 14px; cursor: pointer; }
    .app-shell-tab-right { right: 0; transform: translateY(-50%) translateX(100%); border-right: none; border-radius: 16px 0 0 16px; align-items: center; }
    .app-shell-tab-right::before { content: '<'; position: absolute; left: -28px; top: 50%; transform: translateY(-50%); width: 28px; height: 60px; background: rgba(10, 15, 28, 0.95); border: 1px solid #1f2a44; border-right: none; border-radius: 12px 0 0 12px; display: flex; align-items: center; justify-content: center; color: #4f8cff; font-weight: 900; font-size: 14px; cursor: pointer; }
    @media (hover: hover) { .app-shell-tab-left:hover { transform: translateY(-50%) translateX(0); } .app-shell-tab-right:hover { transform: translateY(-50%) translateX(0); } }
    
    .app-shell-menu-header { border-bottom: 1px solid #1f2a44; padding-bottom: 12px; margin-bottom: 12px; text-align: center; }
    .app-shell-menu-header h2 { color: #e8eef8; font-size: 1.2rem; font-weight: 700; }
    .app-shell-menu-header p { color: #8fa0bd; font-size: 0.7rem; letter-spacing: 1px; }
    .app-shell-item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 16px; border-radius: 12px; background: transparent; border: none; color: #e8eef8; font-size: 0.95rem; font-weight: 500; cursor: pointer; text-align: left; }
    .app-shell-item:hover { background: rgba(79, 140, 255, 0.1); }
    .app-shell-item.active { background: rgba(79, 140, 255, 0.15); border-left: 3px solid #4f8cff; }
    .app-shell-item .icon svg { width: 20px; height: 20px; stroke: #4f8cff; fill: none; stroke-width: 2; }
    
    .app-shell-themes { display: flex; gap: 6px; margin-top: auto; padding-top: 16px; border-top: 1px solid #1f2a44; }

    .app-theme-btn {
      flex: 1; min-width: 0; height: 38px; padding: 0 6px; border-radius: 8px;
      background: rgba(255,255,255,0.05); border: 1px solid transparent; color: #8fa0bd;
      cursor: pointer; font-size: 0.72rem; font-weight: 600; white-space: nowrap;
      display: flex; align-items: center; justify-content: center; gap: 5px;
    }
    .app-theme-btn svg {
      width: 16px; height: 16px; min-width: 16px; max-width: 16px; max-height: 16px; flex-shrink: 0;
      stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
    }
    .app-theme-btn:hover { background: rgba(79, 140, 255, 0.15); color: #e8eef8; }
    .app-theme-btn.active { background: #4f8cff; color: #fff; border-color: #4f8cff; }

    .app-shell-profile-avatar { width: 80px; height: 80px; border-radius: 50%; background: linear-gradient(135deg, #4f8cff, #7aa8ff); display: flex; align-items: center; justify-content: center; color: #fff; font-weight: bold; font-size: 32px; margin-bottom: 12px; overflow: hidden; border: 3px solid #1f2a44; }
    .app-shell-profile-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .app-shell-profile-name { color: #e8eef8; font-size: 1.1rem; font-weight: 600; text-align: center; margin-bottom: 4px; }
    .app-shell-profile-email { color: #8fa0bd; font-size: 0.8rem; text-align: center; margin-bottom: 20px; word-break: break-all; }
    
    .app-shell-btn-logout { width: 100%; max-width: 200px; padding: 10px; background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 12px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 0.9rem; }
    .app-shell-btn-logout:hover { background: rgba(239, 68, 68, 0.2); }
    .app-shell-btn-logout svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; }

    .app-shell-modal-link {
      width: 100%; padding: 12px 16px; margin-top: 4px;
      background: rgba(79, 140, 255, 0.1); color: #e8eef8;
      border: 1px solid rgba(79, 140, 255, 0.25); border-radius: 12px;
      font-weight: 600; font-size: 0.95rem; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 10px;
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
    }

    .mobile-nav-btn {
      background: transparent; border: none; padding: 8px;
      color: #8fa0bd; cursor: pointer; display: flex;
      align-items: center; justify-content: center; transition: 0.2s;
      border-radius: 50%;
    }
    .mobile-nav-btn.active { color: #4f8cff; background: rgba(79, 140, 255, 0.1); }
    .mobile-nav-btn svg { width: 24px; height: 24px; stroke: currentColor; fill: none; stroke-width: 2; }
    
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
    }
    @keyframes slideUp { from { opacity: 0; transform: translate(-50%, 20px); } to { opacity: 1; transform: translate(-50%, 0); } }
    .app-shell-mobile-modal.open { display: flex; }

    .app-shell-mobile-modal .app-shell-themes { width: 100%; justify-content: space-between; }
    .app-shell-mobile-modal .app-theme-btn { height: 50px; padding: 0; }
    .app-shell-mobile-modal .app-theme-btn svg {
      width: 24px; height: 24px; min-width: 24px; max-width: 24px; max-height: 24px;
    }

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
    dark: '<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>',
    light:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    sys:  '<svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    card: '<svg viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
    // ⭐ Novo ícone de Configurações da conta (engrenagem)
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
    subs: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/></svg>'
  };

  // ⭐ Rotas: account adicionada
  const ROUTES = {
    home: "/",
    developer: "/developer/",
    notifications: "/notificacoes",
    pay: "/pay",
    subscriptions: "/assinaturas",
    account: "/account"          // Configurações da conta
  };
  const DETECT = {
    home: ["/", "/index.html", "/home"],
    developer: ["/developer", "/developer/", "/developer/index.html", "/dev"],
    notifications: ["/notificacoes", "/notificacoes/", "/notificacoes.html", "/notifications"],
    pay: ["/pay", "/pay.html"],
    subscriptions: ["/assinaturas", "/assinaturas/", "/assinaturas.html", "/subscriptions"],
    account: ["/account", "/account/", "/account.html", "/conta", "/configuracoes"]
  };

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo",
    authDomain: "html-15e80.firebaseapp.com",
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

  class AppShell {
    constructor(options = {}) {
      this.user = options.user || null;
      this.autoFirebase = options.autoFirebase !== false;
      this.currentView = this._detectView();
      this._firebaseReady = false;
    }

    _detectView() {
      const path = window.location.pathname.replace(/\/+$/, "") || "/";
      for (const [view, paths] of Object.entries(DETECT)) {
        for (const p of paths) { if (path === (p.replace(/\/+$/, "") || "/")) return view; }
      }
      return "home";
    }

    _navigateToView(view) {
      if (view === this.currentView) return;
      window.location.href = ROUTES[view] || "/";
    }

    mount() {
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
        const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js");
        const { getAuth, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js");
        const app = getApps && getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
        const auth = getAuth(app);
        this._auth = auth;

        onAuthStateChanged(auth, async (user) => {
          if (!user) { this.setUser(null); return; }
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
          <button class="app-shell-item" data-view="developer"><span class="icon">${ICONS.dev}</span><span class="label">Desenvolvedor</span></button>
          <button class="app-shell-item" data-view="notifications"><span class="icon">${ICONS.bell}</span><span class="label">Notificações</span></button>
          <button class="app-shell-item" data-view="pay"><span class="icon">${ICONS.card}</span><span class="label">Kloewa Pay</span></button>
          <button class="app-shell-item" data-view="subscriptions"><span class="icon">${ICONS.subs}</span><span class="label">Assinaturas</span></button>
          <!-- ⭐ Configurações da conta também no desktop -->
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
        <button class="app-shell-btn-logout" id="appShellBtnLogout">${ICONS.out} Sair</button>
      `;
      document.body.appendChild(profile);

      this._avatarEl = document.getElementById('appShellAvatar');
      this._nameEl = document.getElementById('appShellName');
      this._emailEl = document.getElementById('appShellEmail');

      document.getElementById('appShellBtnLogout').addEventListener('click', () => {
        if (confirm("Sair da conta?")) {
          if (this._auth) this._auth.signOut().then(() => {
            document.cookie = "firebaseToken=; Domain=.kloewa.ooguy.com; Path=/; Max-Age=0";
            location.href = "https://kloewa.ooguy.com/auth.html";
          });
        }
      });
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

        <button class="app-shell-modal-link" id="appShellPayMobile" data-view="pay">${ICONS.card} Kloewa Pay</button>
        <button class="app-shell-modal-link" id="appShellSubsMobile" data-view="subscriptions">${ICONS.subs} Assinaturas</button>
        <!-- ⭐ Configurações da conta nos três pontinhos -->
        <button class="app-shell-modal-link" id="appShellAccountMobile" data-view="account">${ICONS.settings} Configurações da conta</button>
        
        <div class="app-shell-themes" style="margin-top:20px; border-top: 1px solid #1f2a44; padding-top: 16px;">
          <button class="app-theme-btn" data-set-theme="dark">${ICONS.dark}</button>
          <button class="app-theme-btn" data-set-theme="light">${ICONS.light}</button>
          <button class="app-theme-btn" data-set-theme="system">${ICONS.sys}</button>
        </div>
        
        <button class="app-shell-btn-logout" id="appShellBtnLogoutMobile" style="margin-top:20px;">${ICONS.out} Sair da conta</button>
      `;
      document.body.appendChild(modal);

      const btnMore = document.getElementById('mobileMoreBtn');

      document.getElementById('appShellBtnLogoutMobile').addEventListener('click', () => {
        if (confirm("Sair da conta?")) {
          if (this._auth) this._auth.signOut().then(() => {
            document.cookie = "firebaseToken=; Domain=.kloewa.ooguy.com; Path=/; Max-Age=0";
            location.href = "https://kloewa.ooguy.com/auth.html";
          });
        }
      });

      document.getElementById('appShellPayMobile').addEventListener('click', () => this._navigateToView('pay'));
      document.getElementById('appShellSubsMobile').addEventListener('click', () => this._navigateToView('subscriptions'));
      // ⭐ Configurações da conta (menu dos três pontinhos)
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

      const payMobile = document.getElementById('appShellPayMobile');
      if (payMobile) payMobile.classList.toggle("active", view === "pay");

      const subsMobile = document.getElementById('appShellSubsMobile');
      if (subsMobile) subsMobile.classList.toggle("active", view === "subscriptions");

      // ⭐ Configurações da conta também marca ativo
      const accountMobile = document.getElementById('appShellAccountMobile');
      if (accountMobile) accountMobile.classList.toggle("active", view === "account");
    }
  }

  window.AppShell = AppShell;
})();