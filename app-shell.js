// app-shell.js v4.13.0 — corrigido
(function () {
  "use strict";

  const WORKER_URL = window.WORKER_URL || "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";
  const LOGIN_URL = "https://kloewa.ooguy.com/auth.html";

  // ⭐ Evita montagem dupla
  if (window.__APP_SHELL_MOUNTED__) {
    console.warn("[AppShell] Já montado, ignorando segunda inicialização.");
    return;
  }

  const STYLES = `/* ... mantenha todo o CSS original aqui ... */`;
  // ↑ cole aqui o STYLES original completo (não vou repetir para economizar)

  const ICONS = { /* ... mantenha o ICONS original ... */ };

  const ROUTES = {
    home: "/",
    developer: "/developer/",
    notifications: "/notificacoes",
    pay: "/pay",
    account: "/account",
    ia: "/workspace/ia/",
    workspace: "/workspace/"
  };
  const DETECT = {
    home: ["/", "/index.html", "/home"],
    developer: ["/developer", "/developer/", "/developer/index.html", "/dev"],
    notifications: ["/notificacoes", "/notificacoes/", "/notificacoes.html", "/notifications"],
    pay: ["/pay", "/pay.html"],
    account: ["/account", "/account/", "/account.html", "/conta", "/configuracoes"],
    ia: ["/workspace/ia", "/workspace/ia/", "/workspace/ia/index", "/workspace/ia/index.html"],
    workspace: ["/workspace", "/workspace/", "/workspace/index", "/workspace/index.html"]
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

  // =========================================
  // POP-UP DE CONFIRMAÇÃO (inalterado, só mantido)
  // =========================================
  function showConfirm(opts = {}) {
    const { title = "Tem certeza?", message = "", confirmText = "Confirmar", cancelText = "Cancelar", danger = false, icon = "question" } = opts;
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
        </div>`;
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
          try { previouslyFocused?.focus?.(); } catch (e) {}
        }, 200);
        resolve(result);
      };
      const onKey = (e) => {
        if (e.key === "Escape") { e.preventDefault(); close(false); }
        else if (e.key === "Enter" && document.activeElement !== btnCancel) { e.preventDefault(); close(true); }
        else if (e.key === "Tab") { e.preventDefault(); (document.activeElement === btnConfirm ? btnCancel : btnConfirm).focus(); }
      };
      btnCancel.addEventListener("click", () => close(false));
      btnConfirm.addEventListener("click", () => close(true));
      overlay.addEventListener("click", (e) => { if (e.target === overlay) close(false); });
      document.addEventListener("keydown", onKey, true);
      document.body.appendChild(overlay);
      requestAnimationFrame(() => { overlay.classList.add("show"); btnConfirm.focus(); });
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
    }

    static confirm(opts) { return showConfirm(opts); }

    _detectView() {
      const path = window.location.pathname.replace(/\/+$/, "") || "/";
      const ordem = ["home", "developer", "notifications", "pay", "account", "ia", "workspace"];
      for (const view of ordem) {
        for (const p of (DETECT[view] || [])) {
          if (path === (p.replace(/\/+$/, "") || "/")) return view;
        }
      }
      return "home";
    }

    _navigateToView(view) {
      // ⭐ Recalcula a view atual em tempo real (não confia no cache do constructor)
      const atual = this._detectView();
      if (view === atual) return;
      window.location.href = ROUTES[view] || "/";
    }

    mount() {
      if (this.mounted) return this;           // ⭐ guarda contra dupla montagem
      this.mounted = true;
      window.__APP_SHELL_MOUNTED__ = true;     // ⭐ flag global

      // ⭐ Recalcula a view na hora do mount (não no constructor)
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
        const effective = mode === 'system' ? (mq.matches ? 'dark' : 'light') : mode;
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

    // =========================================
    // ⭐ FIREBASE — usa a MESMA versão do script.js (10.12.2) e reutiliza o app existente
    // =========================================
    async _initFirebaseAuth() {
      try {
        const appMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
        const authMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");

        const { initializeApp, getApps, getApp } = appMod;
        const { getAuth, onAuthStateChanged } = authMod;

        // ⭐ Reutiliza o app já criado pelo script.js (mesma versão 10.12.2)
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
      } catch (e) {
        console.warn("[AppShell] init:", e.message);
      }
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
          confirmText: "Sair", cancelText: "Cancelar", danger: true, icon: "out"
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
          confirmText: "Fazer login", cancelText: "Agora não", icon: "login"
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
          <button class="app-shell-item" data-view="account"><span class="icon">${ICONS.settings}</span><span class="label">Configurações da conta</span></button>
        </nav>
        <div class="app-shell-themes">
          <button class="app-theme-btn" data-set-theme="dark">${ICONS.dark} Dark</button>
          <button class="app-theme-btn" data-set-theme="light">${ICONS.light} Light</button>
          <button class="app-theme-btn" data-set-theme="system">${ICONS.sys} Auto</button>
        </div>`;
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
        <button class="app-shell-btn-logout js-auth-btn" id="appShellBtnLogout">${ICONS.out} Sair</button>`;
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
        <button class="mobile-nav-btn" id="mobileMoreBtn">${ICONS.menu}</button>`;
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
        <button class="app-shell-modal-link" id="appShellAccountMobile" data-view="account">${ICONS.settings} Configurações da conta</button>
        <div class="app-shell-themes" style="margin-top:20px; border-top: 1px solid #1f2a44; padding-top: 16px;">
          <button class="app-theme-btn" data-set-theme="dark">${ICONS.dark}</button>
          <button class="app-theme-btn" data-set-theme="light">${ICONS.light}</button>
          <button class="app-theme-btn" data-set-theme="system">${ICONS.sys}</button>
        </div>
        <button class="app-shell-btn-logout js-auth-btn" data-mobile="1" id="appShellBtnLogoutMobile" style="margin-top:20px;">${ICONS.out} Sair da conta</button>`;
      document.body.appendChild(modal);

      const btnMore = document.getElementById('mobileMoreBtn');
      document.getElementById('appShellBtnLogoutMobile').addEventListener('click', () => this._handleAuthButton());
      document.getElementById('appShellIaMobile').addEventListener('click', () => this._navigateToView('ia'));
      document.getElementById('appShellWorkspaceMobile').addEventListener('click', () => this._navigateToView('workspace'));
      document.getElementById('appShellPayMobile').addEventListener('click', () => this._navigateToView('pay'));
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
      if (this._avatarEl) this._avatarEl.innerHTML = `<div class="app-shell-spinner"></div>`;
      if (this._nameEl) this._nameEl.textContent = "Carregando...";
      if (this._mobileAvatarEl) this._mobileAvatarEl.innerHTML = `<div class="app-shell-spinner"></div>`;
      if (this._mobileNameEl) this._mobileNameEl.textContent = "Carregando...";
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
      if (this._menu) {
        this._menu.querySelectorAll(".app-shell-item").forEach(item => {
          item.classList.toggle("active", item.dataset.view === view);
        });
      }
      const mobileNav = document.querySelector('.app-shell-mobile-nav');
      if (mobileNav) {
        mobileNav.querySelectorAll("[data-view]").forEach(btn => {
          btn.classList.toggle("active", btn.dataset.view === view);
        });
      }
      const map = { ia: 'appShellIaMobile', workspace: 'appShellWorkspaceMobile', pay: 'appShellPayMobile', account: 'appShellAccountMobile' };
      Object.entries(map).forEach(([v, id]) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle("active", view === v);
      });
    }
  }

  window.AppShell = AppShell;
})();