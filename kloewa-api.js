// Kloewa Developer API — cliente JavaScript (v1.0)
// Um arquivo só, sem dependências. Funciona no navegador (como o sdk.js)
// e no Node 18+ (fetch global). Conecta uma vez no SSE da sessão
// (GET /api/sessao) e acompanha os POSTs de chat e workspace por ele.
//
// Uso:
//   const api = new KloewaAPI({ base: "https://api.kloewa.ooguy.com", authId, assinatura, clientToken });
//   api.on("concluido", (d) => console.log("terminou:", d));
//   await api.conectar();
//   const r = await api.chat("oi", { onProgress: (texto) => console.log(texto) });
//   const lista = await api.workspace("listar", {});
//   api.desconectar();
//
//   // ou com o SDK (authId e assinatura vêm dele; o clientToken nunca é
//   // inventado — vem sempre do construtor ou de op.clientToken):
//   const api2 = new KloewaAPI({ sdk, clientToken });
//
// A assinatura é igual à do SDK: HMAC-SHA256 com a assinatura da sessão
// (ou o appToken, em sessão antiga) sobre `${authId}|${ts}`, com ts em
// segundos. Cada requisição usa ts e sig novos. Sem assinatura, manda
// só authId+ts, como o SDK faz. O clientSecret nunca vai neste arquivo
// (é credencial de back-end) e nada sensível é escrito em log.

(function () {
  "use strict";

  // crypto.subtle: no navegador é global; no Node antigo vem do webcrypto.
  function _subtle() {
    if (typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.subtle) return globalThis.crypto.subtle;
    try {
      if (typeof require === "function") {
        const c = require("crypto");
        if (c && c.webcrypto && c.webcrypto.subtle) return c.webcrypto.subtle;
      }
    } catch (e) { /* sem require (navegador) */ }
    return null;
  }

  async function _hmac(chave, msg) {
    const subtle = _subtle();
    if (!subtle) throw new Error("crypto.subtle indisponível (precisa de HTTPS)");
    const k = await subtle.importKey("raw", new TextEncoder().encode(chave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const s = await subtle.sign("HMAC", k, new TextEncoder().encode(msg));
    return Array.from(new Uint8Array(s)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  class KloewaAPI {
    constructor(o) {
      o = o || {};
      this.base = String(o.base || "https://api.kloewa.ooguy.com").replace(/\/+$/, "");
      if (o.sdk) {
        const sdk = o.sdk;
        this.authId = o.authId || (typeof sdk.readSession === "function" ? sdk.readSession() : null) || null;
        this.assinatura = o.assinatura || (typeof sdk.readAssinatura === "function" ? sdk.readAssinatura() : null) || null;
        this.appToken = o.appToken || sdk.appToken || null;
        // O client ID é público (não é segredo): o SDK guarda e o cliente
        // manda junto em cada chamada, para a API saber qual app é.
        this.clientId = o.clientId ||
          (typeof sdk.readClientId === "function" ? sdk.readClientId() : null) ||
          (typeof sdk.getSessao === "function" && sdk.getSessao() ? sdk.getSessao().clientId : null) || null;
      } else {
        this.authId = o.authId || null;
        this.assinatura = o.assinatura || null;
        this.appToken = o.appToken || null;
        this.clientId = o.clientId || null;
      }
      this.clientToken = o.clientToken || null;
      this._ls = {};
      this._sessaoId = null;
      this._infoSessao = null;
      this._ctrl = null;
      this._ligado = false;
      this._conectado = false;
      this._promessaConexao = null;
    }

    get version() { return "1.1"; }
    get sessaoId() { return this._sessaoId; }
    get conectado() { return this._conectado; }

    on(tipo, fn) {
      (this._ls[tipo] = this._ls[tipo] || []).push(fn);
      return () => this.off(tipo, fn);
    }
    off(tipo, fn) {
      if (this._ls[tipo]) this._ls[tipo] = this._ls[tipo].filter((x) => x !== fn);
    }
    _emit(tipo, dados) {
      (this._ls[tipo] || []).forEach((fn) => { try { fn(dados); } catch (e) { /* handler do usuário não pode quebrar o cliente */ } });
    }

    // Assina o pedido. Devolve {ts, sig} ou {ts} quando não há chave
    // (sessão antiga sem assinatura nem appToken — o servidor aceita).
    async _authParams(op) {
      const chave = this.assinatura || this.appToken || null;
      const clientToken = (op && op.clientToken) || this.clientToken || null;
      const clientId = (op && op.clientId) || this.clientId || null;
      if (!chave) return { clientToken: clientToken, clientId: clientId };
      const ts = Math.floor(Date.now() / 1000);
      const sig = await _hmac(chave, this.authId + "|" + ts);
      return { ts: ts, sig: sig, clientToken: clientToken, clientId: clientId };
    }

    // Lê um SSE na mão (nunca EventSource: ele reconecta sozinho e
    // criaria outra sessão). Separa por \n\n, lê "event:" e "data:" e
    // ignora os comentários ": ping" (heartbeat). Rejeita se o leitor
    // falhar; resolve quando o stream termina.
    async _lerSSE(res, aoEvento) {
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      try {
        for (;;) {
          const parte = await reader.read();
          if (parte.done) break;
          buf += dec.decode(parte.value, { stream: true });
          buf = buf.replace(/\r\n/g, "\n");
          let idx;
          while ((idx = buf.indexOf("\n\n")) !== -1) {
            const bloco = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            let evento = "message", dados = "";
            for (const linha of bloco.split("\n")) {
              if (linha.charAt(0) === ":") continue;
              if (linha.indexOf("event:") === 0) evento = linha.slice(6).trim();
              else if (linha.indexOf("data:") === 0) dados += (dados ? "\n" : "") + linha.slice(5).replace(/^ /, "");
            }
            if (dados) aoEvento(evento, dados);
          }
        }
      } finally {
        try { reader.releaseLock(); } catch (e) { /* já solto */ }
      }
    }

    // Fecha tudo por dentro: limpa o sessaoId e avisa uma vez só.
    _encerrar() {
      if (!this._ligado && !this._conectado) return;
      this._ligado = false;
      this._conectado = false;
      this._sessaoId = null;
      this._infoSessao = null;
      this._ctrl = null;
      this._emit("desconectado", {});
    }

    // Abre o SSE da sessão. Resolve no evento "connected" com
    // {sessaoId, appToken, scopes, expiraEm}. Depois continua lendo em
    // segundo plano e despacha iniciado/concluido/erro. Se o stream
    // fechar ou der erro, limpa a sessão e dispara "desconectado".
    async conectar() {
      if (this._sessaoId && this._infoSessao) return this._infoSessao;
      if (this._promessaConexao) return this._promessaConexao;
      this._promessaConexao = this._conectarAgora();
      try { return await this._promessaConexao; }
      finally { this._promessaConexao = null; }
    }

    async _conectarAgora() {
      if (!this.authId) throw new Error("authId é obrigatório");
      const p = await this._authParams();
      const q = new URLSearchParams();
      q.set("authId", this.authId);
      if (p.ts !== undefined) q.set("ts", String(p.ts));
      if (p.sig) q.set("sig", p.sig);
      if (p.clientToken) q.set("clientToken", p.clientToken);
      if (p.clientId) q.set("clientId", p.clientId);
      this._ligado = true;
      const ctrl = new AbortController();
      this._ctrl = ctrl;
      let res;
      try {
        res = await fetch(this.base + "/api/sessao?" + q.toString(), {
          headers: { Accept: "text/event-stream" },
          signal: ctrl.signal,
        });
      } catch (e) {
        this._encerrar();
        if (e && e.name === "AbortError") throw new Error("conexão abortada");
        throw e;
      }
      const tipo = res.headers.get("content-type") || "";
      if (!res.ok || tipo.indexOf("text/event-stream") === -1) {
        this._encerrar();
        let msg = "HTTP " + res.status;
        try { const d = await res.json(); if (d && d.erro) msg = d.erro; } catch (e) { /* corpo não-JSON */ }
        throw new Error(msg);
      }
      return await new Promise((resolve, reject) => {
        let resolvido = false;
        const timer = setTimeout(() => {
          if (resolvido) return;
          resolvido = true;
          try { ctrl.abort(); } catch (e) { /* já abortado */ }
          this._encerrar();
          reject(new Error("tempo esgotado aguardando connected"));
        }, 15000);
        const aoEvento = (evento, dados) => {
          if (evento === "connected") {
            let d = {};
            try { d = JSON.parse(dados); } catch (e) { /* dados inválidos */ }
            this._sessaoId = d.sessaoId || null;
            this._conectado = true;
            this._infoSessao = {
              sessaoId: d.sessaoId || null,
              appToken: d.appToken || null,
              scopes: d.scopes || {},
              expiraEm: d.expiraEm || null,
            };
            if (!resolvido) {
              resolvido = true;
              clearTimeout(timer);
              this._emit("connected", this._infoSessao);
              resolve(this._infoSessao);
            }
            return;
          }
          if (evento === "iniciado" || evento === "concluido" || evento === "erro") {
            let d = {};
            try { d = JSON.parse(dados); } catch (e) { /* dados inválidos */ }
            this._emit(evento, d);
          }
        };
        this._lerSSE(res, aoEvento).catch(() => {}).finally(() => {
          clearTimeout(timer);
          if (!resolvido) {
            resolvido = true;
            this._encerrar();
            reject(new Error("a sessão SSE terminou antes do connected"));
          } else {
            this._encerrar();
          }
        });
      });
    }

    // Envia uma mensagem pela IA. Junta os "delta" em texto, chama
    // op.onProgress(textoAcumulado, delta) e resolve no "done" com
    // {text, chatId}. O "error" do stream (ou um JSON de erro, quando a
    // resposta não é SSE) rejeita com a mensagem do servidor.
    async chat(mensagem, op) {
      op = op || {};
      if (!this.authId) throw new Error("authId é obrigatório");
      if (typeof mensagem !== "string" || !mensagem) throw new Error("mensagem é obrigatória");
      const p = await this._authParams(op);
      const body = { authId: this.authId };
      if (p.ts !== undefined) body.ts = p.ts;
      if (p.sig) body.sig = p.sig;
      if (p.clientToken) body.clientToken = p.clientToken;
      if (p.clientId) body.clientId = p.clientId;
      if (this._sessaoId) body.sessaoId = this._sessaoId;
      body.message = mensagem;
      if (op.chatId) body.chatId = op.chatId;
      if (op.fileId) body.fileId = op.fileId;
      if (op.fileFolder) body.fileFolder = op.fileFolder;
      const res = await fetch(this.base + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const tipo = res.headers.get("content-type") || "";
      if (tipo.indexOf("text/event-stream") === -1) {
        let d = null;
        try { d = await res.json(); } catch (e) { /* corpo não-JSON */ }
        if (d && d.ok) return { text: d.text || d.resposta || "", chatId: d.chatId || null };
        throw new Error((d && d.erro) || ("HTTP " + res.status));
      }
      let texto = "", chatId = op.chatId || null, terminado = false, erroChat = null;
      await this._lerSSE(res, (evento, dados) => {
        let d = {};
        try { d = JSON.parse(dados); } catch (e) { /* dados inválidos */ }
        if (evento === "chatId" && d.chatId) chatId = d.chatId;
        else if (evento === "delta" && typeof d.text === "string") {
          texto += d.text;
          if (typeof op.onProgress === "function") {
            try { op.onProgress(texto, d.text); } catch (e) { /* handler do usuário */ }
          }
        } else if (evento === "done") {
          terminado = true;
          if (d.chatId) chatId = d.chatId;
        } else if (evento === "error") {
          erroChat = new Error(d.erro || "erro no chat");
        }
      });
      if (erroChat) throw erroChat;
      if (!terminado) throw new Error("stream do chat terminou sem done");
      return { text: texto, chatId: chatId };
    }

    // Chama uma ação do Workspace: listar, ler, escrever, criar-pasta,
    // apagar. Devolve o JSON da resposta (ou rejeita com a mensagem de
    // erro do servidor).
    async workspace(acao, params) {
      params = params || {};
      if (!this.authId) throw new Error("authId é obrigatório");
      if (!acao) throw new Error("acao é obrigatória");
      const p = await this._authParams(params);
      const body = { authId: this.authId, acao: acao };
      for (const k of Object.keys(params)) {
        if (k === "clientToken") continue;
        body[k] = params[k];
      }
      if (p.ts !== undefined) body.ts = p.ts;
      if (p.sig) body.sig = p.sig;
      if (p.clientToken) body.clientToken = p.clientToken;
      if (p.clientId) body.clientId = p.clientId;
      if (this._sessaoId) body.sessaoId = this._sessaoId;
      const res = await fetch(this.base + "/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      let d = null;
      try { d = await res.json(); } catch (e) { throw new Error("HTTP " + res.status); }
      if (!d || d.ok === false) throw new Error((d && d.erro) || ("HTTP " + res.status));
      return d;
    }

    // Aborta o SSE da sessão (o servidor apaga o sessaoId) e limpa tudo.
    desconectar() {
      if (this._ctrl) { try { this._ctrl.abort(); } catch (e) { /* já abortado */ } }
      this._encerrar();
    }
  }

  // Exporta conforme o ambiente: navegador (window/globalThis) ou Node
  // (module.exports), sem precisar adaptar o arquivo.
  if (typeof module !== "undefined" && module.exports) {
    module.exports = KloewaAPI;
    module.exports.KloewaAPI = KloewaAPI;
    module.exports.default = KloewaAPI;
  } else if (typeof globalThis !== "undefined") {
    globalThis.KloewaAPI = KloewaAPI;
  }
})();
