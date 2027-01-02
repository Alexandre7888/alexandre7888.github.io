import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo",
  authDomain: "auth.kloewa.ooguy.com",
  databaseURL: "https://html-15e80-default-rtdb.firebaseio.com",
  projectId: "html-15e80",
  storageBucket: "html-15e80.firebasestorage.app",
  messagingSenderId: "1068148640439",
  appId: "1:1068148640439:web:1ac651348e624f6be41b32",
  measurementId: "G-7E1VWN07GM"
};
const API = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";
// Chat principal: abre quando o app abre sem ID na URL (mesmo ID no Worker).
const CHAT_PRINCIPAL_ID = "00000000-0000-4000-8000-000000000001";
const LOGIN_URL = "https://kloewa.ooguy.com/";
const MAX_UPLOAD = 20 * 1024 * 1024;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const $ = id => document.getElementById(id);
const EM_IFRAME = window.self !== window.top;

const ICONS = {
  pin:      `<svg class="ico" viewBox="0 0 24 24"><path d="M12 17v5M8 7l-3 3h14l-3-3M8 7V3h8v4"/></svg>`,
  edit:     `<svg class="ico" viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  trash:    `<svg class="ico" viewBox="0 0 24 24"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6"/></svg>`,
  close:    `<svg class="ico" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  search:   `<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  checkOn:  `<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/></svg>`,
  checkOff: `<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/></svg>`
};

const S = {
  user:null, chatId:null, localTitle:"", chats:[], messages:[], sending:false, uploading:false,
  pendingFile:null, sugestoes:[], sugCarregadas:false,
  selectMode:false, selected:new Set(), carregandoChat:false, chatPendenteRecarga:false, msgSel:-1,
  // Projeto ativo: o chat manda projetoId em toda mensagem e a IA usa a
  // pasta do projeto em todas as operações de arquivo.
  projetoId:null, projetoNome:"",
  // Rolagem: forcarFim = abrir/trocar de chat vai para o fim (última
  // mensagem) e enviar também vai para o fim (ver a resposta chegando).
  forcarFim:false,
  // Resposta rodando em segundo plano (ex.: tarefa foi para um
  // trabalhador): mostra a linha embaixo da mensagem do usuário.
  respostaEmSegundoPlano:false,
  // Envios em paralelo: quantos estão gerando agora (0, 1, 2...).
  // sending continua valendo "tem pelo menos um envio ativo".
  enviosAtivos:0,
  segundoPlanoN:0,
  // Menu: estados de carregamento independentes por operação (nunca
  // bloqueiam o menu inteiro) e estado da lista em si.
  carregandoLista:false, erroLista:null,
  renomeandoId:null, renameValor:null, erroRename:null,
  ops:{ apagando:new Set(), fixando:new Set(), renomeando:new Set(), apagandoLote:false, fixandoLote:false }
};

const SUGESTOES = [
  "Listar as pastas do workspace",
  "Ler um arquivo e resumir",
  "Criar uma página HTML",
  "Explicar um trecho de código"
];

/* ---------- UI: menu, hash ---------- */
/* ---------- Página de conectores (mesmo HTML, estados vindos da API) ---------- */
function abrirConectores() { $("paginaConectores").classList.remove("hidden"); document.body.classList.add("pagina-aberta"); carregarConectores(); }
function fecharConectores() { const p = $("paginaConectores"); if (p) p.classList.add("hidden"); document.body.classList.remove("pagina-aberta"); }
// Abrir a partir do menu hambúrguer: fecha o menu antes (o drawer fica
// por cima da página se ficar aberto).
function abrirConectoresDoMenu() { fecharMenu(); abrirConectores(); }
function abrirConfigDoMenu() { fecharMenu(); abrirConfig(); }
const CONN_ICONES = {
  workspace: `<svg class="ico" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  youtube: `<svg class="ico" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
  pesquisa: `<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>`,
  gmail: `<svg class="ico" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 6L2 7"/></svg>`,
  agenda: `<svg class="ico" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  home: `<svg class="ico" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>`,
  portos: `<svg class="ico" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M13 8l-3 4h2l-1 3 3-4h-2l1-3z"/></svg>`,
  tuya: `<svg class="ico" viewBox="0 0 24 24"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z"/></svg>`,
  codeia: `<svg class="ico" viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  padrao: `<svg class="ico" viewBox="0 0 24 24"><path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0zM12 16v5"/></svg>`
};
// Ícone do conector em SVG (nunca emoji): usado quando a API não devolve
// imagem ou ela falha ao carregar.
function iconeConector(nome) {
  const d = document.createElement("div");
  d.className = "conn-ico";
  d.innerHTML = CONN_ICONES[nome] || CONN_ICONES.padrao;
  return d;
}
// Compartilhamento de tela do Kloewa Code IA: guardado no aparelho.
function telaCompartilhadaCodeIA() {
  try { return localStorage.getItem("kloewa-codeia-tela") === "1"; } catch { return false; }
}

function renderConectores(lista) {
  const wrap = $("connLista");
  if (!wrap) return;
  wrap.textContent = "";
  const erro = $("connErro");
  if (erro) erro.classList.add("hidden");
  const tentar = $("btnConnTentar");
  if (tentar) tentar.classList.add("hidden");
  if (!lista.length) {
    wrap.appendChild(el("p", "modal-sub", "Nenhum conector disponível."));
    return;
  }
  for (const c of lista) {
    const card = el("div", "conn-card" + (c.ativo ? "" : " disabled"));
    const topo = el("div", "conn-topo");
    if (c.icone) {
      const img = document.createElement("img");
      img.className = "conn-ico-img";
      img.src = c.icone;
      img.alt = c.label || c.nome;
      img.onerror = () => { img.replaceWith(iconeConector(c.nome)); };
      topo.appendChild(img);
    } else {
      topo.appendChild(iconeConector(c.nome));
    }
    const info = el("div", "conn-info");
    info.appendChild(el("strong", null, c.label || c.nome));
    info.appendChild(el("small", null, c.desc || ""));
    topo.appendChild(info);
    const btn = el("button", "btn" + (c.ativo ? " pri" : ""), c.ativo ? "Ativo ✓" : "Ativar");
    btn.onclick = async () => {
      if (c.nome === "youtube" && !c.ativo) { await ativarYoutube(btn, c); return; }
      if (["gmail", "agenda", "home", "drive"].includes(c.nome) && !c.ativo) { await ativarGoogle(btn, c); return; }
      if (c.nome === "portos" && !c.ativo) { await ativarPortOS(btn, c); return; }
      if (c.nome === "tuya" && !c.ativo) { await ativarTuya(btn, c); return; }
      btn.disabled = true;
      const antigo = btn.textContent;
      btn.textContent = "Salvando…";
      try {
        const d = await apiPostComRetry("/api/ia/connectors", { name: c.nome, active: !c.ativo });
        renderConectores(d.conectores || []);
        if (!c.ativo) carregarChats(); // ativou: o chat principal ganhou a mensagem
        mostrarToast(c.ativo ? "Conector " + (c.label || c.nome) + " desativado." : "Conector " + (c.label || c.nome) + " ativado.", "sucesso");
      } catch (e) {
        btn.disabled = false;
        btn.textContent = antigo;
        const er = $("connErro");
        if (er) { er.textContent = "Não consegui mudar o conector: " + erroAmigavel(e); er.classList.remove("hidden"); }
      }
    };
    topo.appendChild(btn);
    card.appendChild(topo);
    // Permissões do conector: o que a IA pode fazer com ele, e como —
    // sempre permitir (automático), perguntar (widget) ou negar.
    const perms = Array.isArray(c.permissoes) ? c.permissoes : [];
    if (perms.length) {
      const toggle = el("button", "conn-perm-toggle", "⚙ Permissões");
      const listaPerm = el("div", "conn-perm-lista hidden");
      for (const p of perms) {
        const linha = el("div", "conn-perm-linha");
        const infoP = el("div", "conn-perm-info");
        infoP.appendChild(el("strong", null, p.label));
        infoP.appendChild(el("small", null, p.desc || ""));
        linha.appendChild(infoP);
        const modos = el("div", "conn-perm-modos");
        for (const [valor, rotulo] of [["sempre", "Sempre"], ["perguntar", "Perguntar"], ["negar", "Negar"]]) {
          const b = el("button", "conn-perm-modo" + (p.modo === valor ? " ativo" : ""), rotulo);
          b.onclick = async () => {
            if (b.classList.contains("ativo")) return;
            for (const x of modos.querySelectorAll("button")) x.disabled = true;
            try {
              const d = await apiPostComRetry("/api/ia/permissoes", { conector: c.nome, permissao: p.id, modo: valor });
              if (!d || !d.ok) throw new Error((d && d.erro) || "Não consegui salvar.");
              for (const x of modos.querySelectorAll("button")) { x.disabled = false; x.classList.remove("ativo"); }
              b.classList.add("ativo");
              p.modo = valor;
            } catch (e) {
              for (const x of modos.querySelectorAll("button")) x.disabled = false;
              mostrarToast("Não consegui mudar a permissão: " + erroAmigavel(e), "erro");
            }
          };
          modos.appendChild(b);
        }
        linha.appendChild(modos);
        listaPerm.appendChild(linha);
      }
      toggle.onclick = () => {
        const escondida = listaPerm.classList.toggle("hidden");
        toggle.textContent = escondida ? "⚙ Permissões" : "⚙ Permissões ▲";
      };
      card.appendChild(toggle);
      card.appendChild(listaPerm);
    }
    // Kloewa Code IA: botão "Compartilhar a tela" — liga/desliga o
    // compartilhamento da tela (guardado no aparelho). Ligado, a IA
    // pode tirar prints e clicar/escrever na tela; desligado, ela
    // avisa que está desligado.
    // Mostra sempre (mesmo com o conector desligado): antes o botão
    // só aparecia depois de ativar o conector, e ninguém achava.
    if (c.nome === "codeia") {
      const ligado = telaCompartilhadaCodeIA();
      const btnTela = el("button", "btn" + (ligado ? " pri" : ""), ligado ? "Compartilhar a tela: ligado ✓" : "Compartilhar a tela");
      btnTela.onclick = async () => {
        // Se o conector ainda está desligado, liga ele primeiro para
        // o botão funcionar de primeira (sem precisar voltar e ativar).
        if (!c.ativo) {
          btnTela.disabled = true;
          try {
            const d = await apiPostComRetry("/api/ia/connectors", { name: c.nome, active: true });
            c.ativo = true;
            btn.textContent = "Ativo ✓";
            btn.classList.add("pri");
            if (d && d.conectores) { /* lista atualizada na próxima abertura */ }
            carregarChats();
          } catch (e) {
            btnTela.disabled = false;
            mostrarToast("Não consegui ativar o conector: " + erroAmigavel(e), "erro");
            return;
          }
          btnTela.disabled = false;
        }
        const novo = !telaCompartilhadaCodeIA();
        try { localStorage.setItem("kloewa-codeia-tela", novo ? "1" : "0"); } catch {}
        btnTela.textContent = novo ? "Compartilhar a tela: ligado ✓" : "Compartilhar a tela";
        btnTela.classList.toggle("pri", novo);
        mostrarToast(novo ? "Compartilhamento de tela ligado. A IA já pode ver e clicar na sua tela." : "Compartilhamento de tela desligado.", "sucesso");
      };
      card.appendChild(btnTela);
    }
    wrap.appendChild(card);
  }
}
// POST com uma nova tentativa quando a rede falha (a lista de chats e o
// botão falharam juntos uma vez por uma queda momentânea da conexão).
async function apiPostComRetry(path, body) {
  try {
    return await apiPost(path, body);
  } catch (e) {
    const rede = e instanceof TypeError || /Failed to fetch|NetworkError|Load failed/i.test(e.message || "");
    if (!rede) throw e;
    await new Promise(r => setTimeout(r, 1500));
    return await apiPost(path, body);
  }
}
function erroAmigavel(e) {
  const msg = e && e.message ? e.message : "erro";
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return "Sem conexão com o servidor. Verifique a internet e tente de novo.";
  return msg;
}
// YouTube: ativar abre o login do Google pelo fluxo OAuth com código
// (não o popup do Firebase — ele só devolve o access token de ~1h e
// nunca o refresh token). O Google devolve o código, o servidor troca
// por access + refresh token e guarda os dois no Realtime Database do
// usuário; o refresh renova o acesso sozinho quando expira, sem pedir
// login de novo. A volta do Google cai aqui com ?code= e ?state=.
const YT_OAUTH_REDIRECT = "https://kloewa.ooguy.com/workspace/ia/";
const YT_OAUTH_STATE_CHAVE = "kloewa_yt_oauth_state";
async function ativarYoutube(btn, c) {
  btn.disabled = true;
  const antigo = btn.textContent;
  btn.textContent = "Abrindo login…";
  try {
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
    try { localStorage.setItem(YT_OAUTH_STATE_CHAVE, state); } catch {}
    const d = await apiGet("/api/ia/youtube/oauth/url?state=" + encodeURIComponent(state) + "&redirectUri=" + encodeURIComponent(YT_OAUTH_REDIRECT));
    if (!d || !d.ok || !d.url) throw new Error((d && d.erro) || "Não consegui abrir o login do YouTube.");
    location.href = d.url; // vai para o Google; volta com ?code=
  } catch (e) {
    btn.disabled = false;
    btn.textContent = antigo;
    const er = $("connErro");
    if (er) { er.textContent = "Não consegui ativar o YouTube: " + erroAmigavel(e); er.classList.remove("hidden"); }
  }
}
async function concluirOAuthYoutube() {
  const q = new URLSearchParams(location.search);
  const code = q.get("code"), state = q.get("state"), erro = q.get("error");
  if (!code && !erro) return;
  const esperado = (() => { try { return localStorage.getItem(YT_OAUTH_STATE_CHAVE); } catch { return null; } })();
  try { localStorage.removeItem(YT_OAUTH_STATE_CHAVE); } catch {}
  // Limpa o código da URL (uso único) antes de qualquer coisa.
  history.replaceState(null, "", location.pathname + (location.hash || ""));
  if (erro) {
    mostrarToast("Login do YouTube cancelado.", "erro");
    return;
  }
  if (!state || !esperado || state !== esperado) {
    mostrarToast("Não consegui ativar o YouTube: a volta do login não conferiu.", "erro");
    return;
  }
  try {
    const d = await apiPostComRetry("/api/ia/youtube/oauth/code", { code, redirectUri: YT_OAUTH_REDIRECT });
    if (!d || !d.ok) throw new Error((d && d.erro) || "Não consegui ativar o YouTube.");
    carregarChats();
    mostrarToast("YouTube ativado. O acesso se renova sozinho, sem pedir login de novo.", "sucesso");
    const pg = $("paginaConectores");
    if (pg && pg.classList.contains("hidden")) abrirConectores();
    else carregarConectores();
  } catch (e) {
    mostrarToast("Não consegui ativar o YouTube: " + erroAmigavel(e), "erro");
  }
}
// Gmail, Agenda, Home e Drive: mesmo login do Google do YouTube (mesmo cliente,
// mesmo endereço de retorno), só mudam os escopos. O serviço que está
// sendo ativado fica guardado junto com o state; a volta do Google cai
// aqui com ?code= e ?state=.
const GOOGLE_OAUTH_CHAVE = "kloewa_google_oauth";
async function ativarGoogle(btn, c) {
  btn.disabled = true;
  const antigo = btn.textContent;
  btn.textContent = "Abrindo login…";
  try {
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
    try { localStorage.setItem(GOOGLE_OAUTH_CHAVE, JSON.stringify({ servico: c.nome, state })); } catch {}
    const d = await apiGet("/api/ia/google/oauth/url?servico=" + encodeURIComponent(c.nome) + "&state=" + encodeURIComponent(state));
    if (!d || !d.ok || !d.url) throw new Error((d && d.erro) || ("Não consegui abrir o login do " + (c.label || c.nome) + "."));
    location.href = d.url; // vai para o Google; volta com ?code=
  } catch (e) {
    btn.disabled = false;
    btn.textContent = antigo;
    const er = $("connErro");
    if (er) { er.textContent = "Não consegui ativar o " + (c.label || c.nome) + ": " + erroAmigavel(e); er.classList.remove("hidden"); }
  }
}
async function concluirOAuthGoogle() {
  const q = new URLSearchParams(location.search);
  const code = q.get("code"), state = q.get("state"), erro = q.get("error");
  if (!code && !erro) return;
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem(GOOGLE_OAUTH_CHAVE) || "null"); } catch {}
  // Só é um login do Google (Gmail/Agenda/Home) se o state da volta for
  // o que guardamos. Se não for, é a volta do YouTube (ou outra) — não
  // mexe na URL e deixa o outro handler cuidar.
  if (!state || !guardado || !guardado.servico || state !== guardado.state) return;
  try { localStorage.removeItem(GOOGLE_OAUTH_CHAVE); } catch {}
  const servico = guardado.servico;
  const rotulo = servico === "gmail" ? "Gmail" : servico === "agenda" ? "Google Agenda" : servico === "home" ? "Google Home" : servico === "drive" ? "Google Drive" : servico;
  // Limpa o código da URL (uso único) antes de qualquer coisa.
  history.replaceState(null, "", location.pathname + (location.hash || ""));
  if (erro) {
    mostrarToast("Login do " + rotulo + " cancelado.", "erro");
    return;
  }
  try {
    const d = await apiPostComRetry("/api/ia/google/oauth/code", { code, servico, redirectUri: YT_OAUTH_REDIRECT });
    if (!d || !d.ok) throw new Error((d && d.erro) || ("Não consegui ativar o " + rotulo + "."));
    carregarChats();
    mostrarToast(rotulo + " ativado. O acesso se renova sozinho, sem pedir login de novo.", "sucesso");
    const pg = $("paginaConectores");
    if (pg && pg.classList.contains("hidden")) abrirConectores();
    else carregarConectores();
  } catch (e) {
    mostrarToast("Não consegui ativar o " + rotulo + ": " + erroAmigavel(e), "erro");
  }
}
async function carregarConectores() {
  const wrap = $("connLista");
  if (!wrap) return;
  wrap.textContent = "";
  wrap.appendChild(el("p", "modal-sub", "Carregando conectores…"));
  try {
    const d = await apiGet("/api/ia/connectors");
    renderConectores(d.conectores || []);
  } catch (e) {
    wrap.textContent = "";
    const er = $("connErro");
    if (er) { er.textContent = "Não consegui carregar os conectores: " + (e.message || "erro"); er.classList.remove("hidden"); }
    const tentar = $("btnConnTentar");
    if (tentar) tentar.classList.remove("hidden");
  }
}
/* ---------- Projetos ---------- */
// Um projeto é uma pasta no Workspace (Projetos/<nome>) onde a IA guarda
// os arquivos dele (código, site, app). Criar um projeto aqui ou pelo
// chat cria a mesma pasta. Ativar um projeto manda projetoId em toda
// mensagem e a IA usa a pasta dele em tudo.
function abrirProjetos() { $("paginaProjetos").classList.remove("hidden"); document.body.classList.add("pagina-aberta"); projetoDetalheId = null; const det = $("projetoDetalhe"); if (det) det.classList.add("hidden"); const listaWrap = $("projetosListaWrap"); if (listaWrap) listaWrap.classList.remove("hidden"); esconderSeletorIcone(); pintarIcone($("iconeNovoProjetoPrev"), iconeNovoProjeto); carregarProjetos(); }
function fecharProjetos() { const p = $("paginaProjetos"); if (p) p.classList.add("hidden"); document.body.classList.remove("pagina-aberta"); }
function abrirProjetosDoMenu() { fecharMenu(); abrirProjetos(); }
function renderProjetoChip() {
  const chip = $("projetoChip");
  if (!chip) return;
  if (S.projetoId && S.projetoNome) {
    const nome = $("projetoChipNome");
    if (nome) nome.textContent = S.projetoNome;
    chip.classList.remove("hidden");
  } else {
    chip.classList.add("hidden");
  }
}
function sairProjeto() {
  S.projetoId = null;
  S.projetoNome = "";
  renderProjetoChip();
}
// ---------- Ícones SVG dos projetos (Iconify) ----------
// A API do Iconify é pública e gratuita, sem chave: mais de 200 mil
// ícones SVG de código aberto (Material, Lucide, Font Awesome, Tabler...).
// Buscar: GET https://api.iconify.design/search?query=<termo>&limit=32
// SVG:    GET https://api.iconify.design/<prefixo>/<nome>.svg
// O SVG usa fill="currentColor", então quando vai para dentro da página
// ele pega a cor do tema (claro/escuro) sozinho. Ícone é sempre SVG,
// nunca emoji.
const ICONIFY_BASE = "https://api.iconify.design";
const ICONE_PASTA_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em"><path fill="currentColor" d="M10 4H4c-1.11 0-2 .89-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8z"/></svg>';
const cacheIconeSvg = new Map();
const cacheBuscaIcone = new Map();
function iconeSvgUrl(id) {
  const i = String(id || "").indexOf(":");
  if (i <= 0) return "";
  return ICONIFY_BASE + "/" + id.slice(0, i) + "/" + id.slice(i + 1) + ".svg";
}
async function buscarIcones(termo) {
  const t = String(termo || "").trim().toLowerCase();
  if (!t) return [];
  if (cacheBuscaIcone.has(t)) return cacheBuscaIcone.get(t);
  const r = await fetch(ICONIFY_BASE + "/search?query=" + encodeURIComponent(t) + "&limit=32");
  if (!r.ok) throw new Error("Não consegui buscar os ícones.");
  const d = await r.json().catch(() => ({}));
  const ids = Array.isArray(d.icons) ? d.icons.filter(x => typeof x === "string" && x.includes(":")).slice(0, 32) : [];
  cacheBuscaIcone.set(t, ids);
  return ids;
}
async function svgIcone(id) {
  if (!id || !id.includes(":")) return null;
  if (cacheIconeSvg.has(id)) return cacheIconeSvg.get(id);
  try {
    const r = await fetch(iconeSvgUrl(id));
    if (!r.ok) return null;
    let svg = await r.text();
    svg = svg.replace(/width="[^"]*"/, 'width="1em"').replace(/height="[^"]*"/, 'height="1em"');
    cacheIconeSvg.set(id, svg);
    return svg;
  } catch { return null; }
}
// Pinta um <span> com o ícone (ou a pasta padrão, se não tiver ícone).
async function pintarIcone(elm, id) {
  if (!elm) return;
  if (!id) { elm.innerHTML = ICONE_PASTA_SVG; return; }
  const svg = await svgIcone(id);
  elm.innerHTML = svg || ICONE_PASTA_SVG;
}
// Ícone escolhido ao criar um projeto, e o projeto alvo ao mudar o ícone.
let iconeNovoProjeto = "";
let iconeAlvoProjeto = null;
let listaProjetos = [];
function mostrarSeletorIcone() { const s = $("seletorIcone"); if (s) s.classList.remove("hidden"); }
function esconderSeletorIcone() { const s = $("seletorIcone"); if (s) s.classList.add("hidden"); }
function renderGradeIcones(ids) {
  const grade = $("gradeIcones");
  if (!grade) return;
  grade.textContent = "";
  const msg = $("gradeIconesMsg");
  if (!ids.length) { if (msg) msg.textContent = "Nenhum ícone achado. Tente outra palavra."; return; }
  if (msg) msg.textContent = ids.length + " ícones — toque em um para escolher.";
  const atual = iconeAlvoProjeto ? ((listaProjetos || []).find(x => x && x.id === iconeAlvoProjeto) || {}).icone || "" : iconeNovoProjeto;
  for (const id of ids) {
    const b = el("button", "grade-icone" + (id === atual ? " selecionado" : ""));
    b.type = "button";
    b.title = id;
    const sp = el("span");
    sp.innerHTML = ICONE_PASTA_SVG;
    b.appendChild(sp);
    b.onclick = () => escolherIcone(id);
    grade.appendChild(b);
    pintarIcone(sp, id);
  }
}
async function buscarIconesPicker() {
  const inp = $("txtBuscarIcone");
  const termo = inp ? inp.value.trim() : "";
  const grade = $("gradeIcones");
  const msg = $("gradeIconesMsg");
  if (!termo) { if (msg) msg.textContent = "Digite uma palavra para buscar ícones."; if (grade) grade.textContent = ""; return; }
  if (msg) msg.textContent = "Buscando ícones…";
  try {
    const ids = await buscarIcones(termo);
    renderGradeIcones(ids);
  } catch (e) {
    if (msg) msg.textContent = "Não consegui buscar os ícones: " + (e.message || "erro");
  }
}
function abrirSeletorIconeParaCriar() {
  iconeAlvoProjeto = null;
  mostrarSeletorIcone();
  const inp = $("txtBuscarIcone");
  if (inp && !inp.value.trim()) inp.value = "folder";
  buscarIconesPicker();
}
function abrirSeletorIconeParaMudar(pid) {
  iconeAlvoProjeto = pid;
  mostrarSeletorIcone();
  const inp = $("txtBuscarIcone");
  if (inp && !inp.value.trim()) inp.value = "folder";
  buscarIconesPicker();
}
async function escolherIcone(id) {
  if (iconeAlvoProjeto) {
    const pid = iconeAlvoProjeto;
    iconeAlvoProjeto = null;
    esconderSeletorIcone();
    try {
      await apiPatch("/api/ia/projetos/" + encodeURIComponent(pid), { icone: id });
      mostrarToast("Ícone do projeto atualizado.", "sucesso");
      const p = (listaProjetos || []).find(x => x && x.id === pid);
      if (p) p.icone = id;
      carregarProjetos();
      if (projetoDetalheId === pid) abrirDetalheProjeto(pid);
    } catch (e) {
      mostrarToast("Não consegui mudar o ícone: " + (e.message || "erro"), "erro");
    }
    return;
  }
  iconeNovoProjeto = id;
  pintarIcone($("iconeNovoProjetoPrev"), id);
  esconderSeletorIcone();
}
function contarChatsProjeto(id) {
  return (S.chats || []).filter(c => c && c.projetoId === id).length;
}
function renderProjetos(lista, limite) {
  const wrap = $("projetosLista");
  if (!wrap) return;
  wrap.textContent = "";
  listaProjetos = Array.isArray(lista) ? lista : [];
  const er = $("projErro");
  if (er) er.classList.add("hidden");
  if (typeof limite === "number") {
    wrap.appendChild(el("p", "modal-sub", lista.length + " de " + limite + " projetos" + (lista.length >= limite ? " — limite atingido. No Mensal e no Anual não tem limite." : "")));
  }
  if (!lista.length) {
    wrap.appendChild(el("p", "modal-sub", "Nenhum projeto ainda. Crie um acima ou peça para a IA criar um no chat."));
    return;
  }
  // Pasta do projeto (como no ChatGPT): ícone + nome + data e nº de
  // chats dentro. Tocar na pasta abre os chats dela. Não tem "usar
  // projeto" aqui — a pasta é só uma pasta de chats, não uma ativação.
  for (const p of lista) {
    const card = el("div", "proj-pasta");
    const iconeWrap = el("div", "proj-pasta-icone");
    const iconeSpan = el("span");
    iconeSpan.innerHTML = ICONE_PASTA_SVG;
    iconeWrap.appendChild(iconeSpan);
    pintarIcone(iconeSpan, p.icone || "");
    const info = el("div", "proj-pasta-info");
    info.appendChild(el("strong", null, p.nome));
    // A contagem vem do Worker (GET /api/ia/projetos traz "chats" por
    // pasta); se não vier, conta na lista carregada.
    const n = typeof p.chats === "number" ? p.chats : contarChatsProjeto(p.id);
    const data = p.criadoEm ? new Date(p.criadoEm).toLocaleDateString("pt-BR") : "";
    const sub = [data, n + (n === 1 ? " chat" : " chats")].filter(Boolean).join(" · ") + ((p.planilhas && p.planilhas.length) ? " · " + p.planilhas.length + " planilha" + (p.planilhas.length > 1 ? "s" : "") : "");
    info.appendChild(el("small", null, sub));
    card.appendChild(iconeWrap);
    card.appendChild(info);
    card.onclick = () => abrirDetalheProjeto(p.id);
    wrap.appendChild(card);
  }
}
// Detalhe de um projeto: os chats guardados dentro da pasta.
let projetoDetalheId = null;
async function abrirDetalheProjeto(id) {
  const p = (listaProjetos || []).find(x => x && x.id === id);
  if (!p) return;
  projetoDetalheId = id;
  const listaWrap = $("projetosListaWrap");
  if (listaWrap) listaWrap.classList.add("hidden");
  const det = $("projetoDetalhe");
  if (det) det.classList.remove("hidden");
  esconderSeletorIcone();
  const nomeEl = $("detalheNome");
  if (nomeEl) nomeEl.textContent = p.nome;
  const n = typeof p.chats === "number" ? p.chats : contarChatsProjeto(p.id);
  const data = p.criadoEm ? new Date(p.criadoEm).toLocaleDateString("pt-BR") : "";
  const subEl = $("detalheSub");
  if (subEl) subEl.textContent = [data, n + (n === 1 ? " chat" : " chats"), p.pasta || ""].filter(Boolean).join(" · ");
  pintarIcone($("detalheIcone"), p.icone || "");
  // Os chats da pasta vêm do Worker (o histórico principal não traz
  // os chats de pasta, então a pasta busca os dela aqui).
  const wrap = $("detalheChats");
  if (wrap) { wrap.textContent = ""; wrap.appendChild(el("p", "modal-sub", "Carregando chats…")); }
  try {
    const d = await apiGet("/api/ia/chats?projetoId=" + encodeURIComponent(id));
    renderDetalheChats(p, d.chats || []);
  } catch (e) {
    if (wrap) { wrap.textContent = ""; wrap.appendChild(el("p", "modal-sub", "Não consegui carregar os chats da pasta: " + (e.message || "erro"))); }
  }
}
function renderDetalheChats(p, chats) {
  const wrap = $("detalheChats");
  if (!wrap) return;
  wrap.textContent = "";
  if (!chats.length) {
    wrap.appendChild(el("p", "modal-sub", "Nenhum chat nesta pasta ainda. Toque em \"Novo chat\" para criar um aqui dentro."));
    return;
  }
  for (const c of chats) {
    const row = el("div", "proj-pasta");
    const info = el("div", "proj-pasta-info");
    info.appendChild(el("strong", null, c.title || "Conversa"));
    info.appendChild(el("small", null, c.updatedAt ? new Date(c.updatedAt).toLocaleDateString("pt-BR") : ""));
    row.appendChild(info);
    row.onclick = () => {
      // Entrar no chat já ativa o projeto sozinho, sem botão nenhum:
      // o chat passa a ser da pasta e some do histórico. Tocar na
      // pasta abre ela; tocar no chat dentro dela entra no chat com
      // o projeto ativo.
      S.projetoId = p.id;
      S.projetoNome = p.nome || "";
      renderProjetoChip();
      fecharProjetos();
      abrirChat(c.id);
    };
    wrap.appendChild(row);
  }
}
function voltarListaProjetos() {
  projetoDetalheId = null;
  const det = $("projetoDetalhe");
  if (det) det.classList.add("hidden");
  const listaWrap = $("projetosListaWrap");
  if (listaWrap) listaWrap.classList.remove("hidden");
  esconderSeletorIcone();
}
function voltarProjetos() {
  // Na pasta aberta, voltar vai para a lista de pastas; na lista, fecha a página.
  if (projetoDetalheId) { voltarListaProjetos(); return; }
  fecharProjetos();
}
function novoChatProjeto() {
  const p = (listaProjetos || []).find(x => x && x.id === projetoDetalheId);
  if (!p) return;
  // O chat novo nasce DENTRO da pasta: guarda o projeto no chat sem
  // "ativar" nada nem avisar — a pasta é só uma pasta de chats.
  S.projetoId = p.id;
  S.projetoNome = p.nome || "";
  renderProjetoChip();
  fecharProjetos();
  novoChat();
}
async function carregarProjetos() {
  const wrap = $("projetosLista");
  if (!wrap) return;
  wrap.textContent = "";
  wrap.appendChild(el("p", "modal-sub", "Carregando projetos…"));
  try {
    const d = await apiGet("/api/ia/projetos");
    renderProjetos(d.projetos || [], d.limiteProjetos);
  } catch (e) {
    wrap.textContent = "";
    const er = $("projErro");
    if (er) { er.textContent = "Não consegui carregar os projetos: " + (e.message || "erro"); er.classList.remove("hidden"); }
  }
}
// Trava da criação de projeto: enquanto uma criação está no ar, o
// botão fica rodando e outro clique (ou Enter) não faz outra requisição.
let criandoProjeto = false;
async function criarProjeto() {
  if (criandoProjeto) return;
  const inp = $("txtNovoProjeto");
  const nome = inp ? inp.value.trim() : "";
  const er = $("projErro");
  if (er) er.classList.add("hidden");
  if (!nome) { if (er) { er.textContent = "Dê um nome para o projeto."; er.classList.remove("hidden"); } return; }
  const btn = $("btnCriarProjeto");
  criandoProjeto = true;
  const txtBtn = btn ? btn.textContent : "";
  if (btn) { btn.disabled = true; btn.classList.add("carregando"); btn.textContent = "Criando…"; }
  try {
    const d = await apiPost("/api/ia/projetos", { nome, icone: iconeNovoProjeto || "" });
    if (inp) inp.value = "";
    iconeNovoProjeto = "";
    pintarIcone($("iconeNovoProjetoPrev"), "");
    esconderSeletorIcone();
    mostrarToast("Projeto \"" + (d.projeto && d.projeto.nome ? d.projeto.nome : nome) + "\" criado na pasta " + (d.projeto && d.projeto.pasta ? d.projeto.pasta : "") + ".", "sucesso");
    carregarProjetos();
  } catch (e) {
    if (er) { er.textContent = e.message || "Não consegui criar o projeto."; er.classList.remove("hidden"); }
  } finally {
    criandoProjeto = false;
    if (btn) { btn.disabled = false; btn.classList.remove("carregando"); btn.textContent = txtBtn || "Criar projeto"; }
  }
}
// Port OS (MCP): mesmo padrão do Google, mas o login é no Port OS
// (OAuth 2.1 com PKCE). O state, o code_verifier e o client_id ficam
// guardados até a volta, que cai aqui com ?code= e ?state=.
const PORTOS_OAUTH_CHAVE = "kloewa_portos_oauth";
async function ativarPortOS(btn, c) {
  btn.disabled = true;
  const antigo = btn.textContent;
  btn.textContent = "Abrindo login…";
  try {
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
    const d = await apiGet("/api/ia/portos/oauth/url?state=" + encodeURIComponent(state));
    if (!d || !d.ok || !d.url || !d.verifier || !d.clientId) throw new Error((d && d.erro) || "Não consegui abrir o login do Port OS.");
    try { localStorage.setItem(PORTOS_OAUTH_CHAVE, JSON.stringify({ state, verifier: d.verifier, clientId: d.clientId })); } catch {}
    location.href = d.url; // vai para o Port OS; volta com ?code=
  } catch (e) {
    btn.disabled = false;
    btn.textContent = antigo;
    const er = $("connErro");
    if (er) { er.textContent = "Não consegui ativar o " + (c.label || c.nome) + ": " + erroAmigavel(e); er.classList.remove("hidden"); }
  }
}
async function concluirOAuthPortOS() {
  const q = new URLSearchParams(location.search);
  const code = q.get("code"), state = q.get("state"), erro = q.get("error");
  if (!code && !erro) return;
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem(PORTOS_OAUTH_CHAVE) || "null"); } catch {}
  // Só é um login do Port OS se o state da volta for o que guardamos.
  // Se não for, é a volta de outro login — não mexe na URL e deixa o
  // outro handler cuidar.
  if (!state || !guardado || !guardado.verifier || !guardado.clientId || state !== guardado.state) return;
  try { localStorage.removeItem(PORTOS_OAUTH_CHAVE); } catch {}
  // Limpa o código da URL (uso único) antes de qualquer coisa.
  history.replaceState(null, "", location.pathname + (location.hash || ""));
  if (erro) {
    mostrarToast("Login do Port OS cancelado.", "erro");
    return;
  }
  try {
    const d = await apiPostComRetry("/api/ia/portos/oauth/code", { code, clientId: guardado.clientId, verifier: guardado.verifier, redirectUri: YT_OAUTH_REDIRECT });
    if (!d || !d.ok) throw new Error((d && d.erro) || "Não consegui ativar o Port OS.");
    carregarChats();
    mostrarToast("Port OS ativado. O acesso se renova sozinho, sem pedir login de novo.", "sucesso");
    const pg = $("paginaConectores");
    if (pg && pg.classList.contains("hidden")) abrirConectores();
    else carregarConectores();
  } catch (e) {
    mostrarToast("Não consegui ativar o Port OS: " + erroAmigavel(e), "erro");
  }
}

const TUYA_OAUTH_CHAVE = "kloewa_tuya_oauth";
async function ativarTuya(btn, c) {
  btn.disabled = true;
  const antigo = btn.textContent;
  btn.textContent = "Abrindo login…";
  try {
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
    const d = await apiGet("/api/ia/tuya/oauth/url?state=" + encodeURIComponent(state));
    if (!d || !d.ok || !d.url || !d.verifier || !d.clientId) throw new Error((d && d.erro) || "Não consegui abrir o login da Tuya.");
    try { localStorage.setItem(TUYA_OAUTH_CHAVE, JSON.stringify({ state, verifier: d.verifier, clientId: d.clientId })); } catch {}
    location.href = d.url; // vai para a Tuya; volta com ?code=
  } catch (e) {
    btn.disabled = false;
    btn.textContent = antigo;
    const er = $("connErro");
    if (er) { er.textContent = "Não consegui ativar o " + (c.label || c.nome) + ": " + erroAmigavel(e); er.classList.remove("hidden"); }
  }
}
async function concluirOAuthTuya() {
  const q = new URLSearchParams(location.search);
  const code = q.get("code"), state = q.get("state"), erro = q.get("error");
  if (!code && !erro) return;
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem(TUYA_OAUTH_CHAVE) || "null"); } catch {}
  // Só é um login da Tuya se o state da volta for o que guardamos.
  // Se não for, é a volta de outro login — não mexe na URL e deixa o
  // outro handler cuidar.
  if (!state || !guardado || !guardado.verifier || !guardado.clientId || state !== guardado.state) return;
  try { localStorage.removeItem(TUYA_OAUTH_CHAVE); } catch {}
  // Limpa o código da URL (uso único) antes de qualquer coisa.
  history.replaceState(null, "", location.pathname + (location.hash || ""));
  if (erro) {
    mostrarToast("Login da Tuya cancelado.", "erro");
    return;
  }
  try {
    const d = await apiPostComRetry("/api/ia/tuya/oauth/code", { code, clientId: guardado.clientId, verifier: guardado.verifier, redirectUri: YT_OAUTH_REDIRECT });
    if (!d || !d.ok) throw new Error((d && d.erro) || "Não consegui ativar a Tuya.");
    carregarChats();
    mostrarToast("Tuya / Smart Life ativado. O acesso se renova sozinho, sem pedir login de novo.", "sucesso");
    const pg = $("paginaConectores");
    if (pg && pg.classList.contains("hidden")) abrirConectores();
    else carregarConectores();
  } catch (e) {
    mostrarToast("Não consegui ativar a Tuya: " + erroAmigavel(e), "erro");
  }
}

/* ---------- Página de configurações (mesmo HTML) ---------- */
// O relógio mostra a hora ao vivo no fuso escolhido; trocar o fuso salva
// no servidor na hora (a IA passa a agendar tarefas nessa hora).
let cfgRelogioTimer = null;
function abrirConfig() { $("paginaConfig").classList.remove("hidden"); document.body.classList.add("pagina-aberta"); carregarConfig(); }
function fecharConfig() {
  const p = $("paginaConfig");
  if (p) p.classList.add("hidden");
  document.body.classList.remove("pagina-aberta");
  if (cfgRelogioTimer) { clearInterval(cfgRelogioTimer); cfgRelogioTimer = null; }
}
// Fuso horário: painel próprio (como os Conectores), aberto do cartão
// nas Configurações. O relógio e o seletor moram aqui, não na página
// de Configurações.
function abrirFuso() { $("paginaFuso").classList.remove("hidden"); document.body.classList.add("pagina-aberta"); carregarConfig(); }
function fecharFuso() {
  const p = $("paginaFuso");
  if (p) p.classList.add("hidden");
  document.body.classList.remove("pagina-aberta");
  if (cfgRelogioTimer) { clearInterval(cfgRelogioTimer); cfgRelogioTimer = null; }
}
function relogioConfig(fuso) {
  try {
    const agora = new Date();
    const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(agora);
    const data = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(agora);
    let gmt = "";
    try {
      const parte = new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, timeZoneName: "shortOffset" }).formatToParts(agora).find(x => x.type === "timeZoneName");
      gmt = parte ? parte.value : "";
    } catch {}
    const h = $("cfgHora"), d = $("cfgData"), z = $("cfgZona");
    if (h) h.textContent = hora;
    if (d) d.textContent = data;
    if (z) z.textContent = fuso + (gmt ? " (" + gmt + ")" : "");
  } catch {}
}
function iniciarRelogioConfig(fuso) {
  if (cfgRelogioTimer) clearInterval(cfgRelogioTimer);
  relogioConfig(fuso);
  cfgRelogioTimer = setInterval(() => relogioConfig(fuso), 1000);
}

// Personalização: instruções, sobre mim e modo de resposta — guardados no
// servidor (como o fuso horário), então valem em todos os aparelhos.
// persSalva guarda os últimos valores carregados/salvos: se o salvamento
// falhar, os campos voltam para eles.
let persSalva = { instrucoes: "", sobreMim: "", modo: "normal" };
async function carregarPersonalizacao() {
  const sobre = $("txtSobreMim"), inst = $("txtInstrucoes"), modo = $("selModo");
  const estado = $("persEstado"), erro = $("persErro");
  if (erro) erro.classList.add("hidden");
  if (estado) estado.textContent = "Carregando…";
  try {
    const d = await apiGet("/api/ia/personalizacao");
    persSalva = { instrucoes: d.instrucoes || "", sobreMim: d.sobreMim || "", modo: ["rapido", "normal", "pensar"].includes(d.modo) ? d.modo : "normal" };
    if (sobre) sobre.value = persSalva.sobreMim;
    if (inst) inst.value = persSalva.instrucoes;
    if (modo) modo.value = persSalva.modo;
    if (estado) estado.textContent = "";
  } catch (e) {
    if (erro) { erro.textContent = "Não consegui carregar a personalização: " + erroAmigavel(e); erro.classList.remove("hidden"); }
    if (estado) estado.textContent = "";
  }
}
function abrirPersonalizacao() { $("paginaPersonalizacao").classList.remove("hidden"); document.body.classList.add("pagina-aberta"); carregarPersonalizacao(); }
function fecharPersonalizacao() {
  const p = $("paginaPersonalizacao");
  if (p) p.classList.add("hidden");
  document.body.classList.remove("pagina-aberta");
}
async function salvarPersonalizacao() {
  const sobre = $("txtSobreMim"), inst = $("txtInstrucoes"), modo = $("selModo");
  const estado = $("persEstado"), erro = $("persErro"), btn = $("btnSalvarPersonalizacao");
  if (erro) erro.classList.add("hidden");
  if (estado) estado.textContent = "Salvando…";
  if (btn) btn.disabled = true;
  try {
    const d = await apiPost("/api/ia/personalizacao", { instrucoes: inst ? inst.value : "", sobreMim: sobre ? sobre.value : "", modo: modo ? modo.value : "normal" });
    persSalva = { instrucoes: d.instrucoes || "", sobreMim: d.sobreMim || "", modo: d.modo || "normal" };
    if (sobre) sobre.value = persSalva.sobreMim;
    if (inst) inst.value = persSalva.instrucoes;
    if (modo) modo.value = persSalva.modo;
    if (estado) estado.textContent = "Salvo ✓";
    mostrarToast("Personalização salva.", "sucesso");
  } catch (e) {
    if (sobre) sobre.value = persSalva.sobreMim;
    if (inst) inst.value = persSalva.instrucoes;
    if (modo) modo.value = persSalva.modo;
    if (erro) { erro.textContent = "Não consegui salvar: " + erroAmigavel(e); erro.classList.remove("hidden"); }
    if (estado) estado.textContent = "";
  } finally { if (btn) btn.disabled = false; }
}

// Aparência: tema e tamanho da letra — guardados no aparelho (localStorage),
// então cada aparelho tem o seu.
function lerAparencia() {
  try {
    const d = JSON.parse(localStorage.getItem("kloewa-aparencia") || "{}") || {};
    return { tema: d.tema === "claro" ? "claro" : "escuro", fonte: ["pequena", "normal", "grande"].includes(d.fonte) ? d.fonte : "normal" };
  } catch { return { tema: "escuro", fonte: "normal" }; }
}
function aplicarAparencia() {
  const a = lerAparencia();
  document.body.classList.toggle("tema-claro", a.tema === "claro");
  document.body.classList.toggle("fonte-pequena", a.fonte === "pequena");
  document.body.classList.toggle("fonte-grande", a.fonte === "grande");
  const t = $("selTema"), f = $("selFonte");
  if (t) t.value = a.tema;
  if (f) f.value = a.fonte;
}
function salvarAparencia() {
  const t = $("selTema"), f = $("selFonte");
  const a = { tema: t ? t.value : "escuro", fonte: f ? f.value : "normal" };
  try { localStorage.setItem("kloewa-aparencia", JSON.stringify(a)); } catch {}
  aplicarAparencia();
}
function abrirAparencia() { $("paginaAparencia").classList.remove("hidden"); document.body.classList.add("pagina-aberta"); aplicarAparencia(); }
function fecharAparencia() {
  const p = $("paginaAparencia");
  if (p) p.classList.add("hidden");
  document.body.classList.remove("pagina-aberta");
}

/* ---------- Notificações proativas ---------- */
// Banner de notificações comerciais: aparece ao entrar na IA enquanto
// o usuário ainda não respondeu (comerciais null). A resposta é salva
// no servidor e o banner some.
async function verificarBannerComerciais() {
  const banner = $("bannerComerciais");
  if (!banner) return;
  let cfg = null;
  try { cfg = await apiGet("/api/ia/notificacoes"); } catch { return; }
  if (!cfg || cfg.comerciais !== null) { banner.classList.add("hidden"); return; }
  banner.classList.remove("hidden");
}
async function responderBannerComerciais(aceitou) {
  const banner = $("bannerComerciais");
  try { await apiPost("/api/ia/notificacoes", { comerciais: aceitou }); } catch (e) { mostrarToast("Não consegui salvar: " + erroAmigavel(e), "erro"); return; }
  if (banner) banner.classList.add("hidden");
  mostrarToast(aceitou ? "Notificações comerciais ativadas." : "Tudo bem, sem ofertas.", "sucesso");
}

/* ---------- Popup: instalar o Kloewa Code IA CLI ---------- */
// Aparece uma vez por aparelho, ao entrar na IA depois do login.
// "Sim, quero" abre a documentação na aba do CLI e não mostra de novo;
// "Não, não quero" fecha e não mostra de novo. O X só fecha (mostra
// de novo na próxima visita). Quem recusou volta por Configurações >
// Instalar CLI, que abre a mesma documentação.
const POPUP_CLI_CHAVE = "kloewa-cli-popup";
const DOCS_CLI_URL = "/docs.html#cli";
function abrirDocsCli() { try { window.open(DOCS_CLI_URL, "_blank"); } catch { location.href = DOCS_CLI_URL; } }
function verificarPopupCli() {
  const modal = $("popupCli");
  if (!modal) return;
  let escolha = null;
  try { escolha = localStorage.getItem(POPUP_CLI_CHAVE); } catch {}
  if (escolha) return;
  setTimeout(() => {
    try { if (localStorage.getItem(POPUP_CLI_CHAVE)) return; } catch {}
    modal.classList.add("open");
  }, 1500);
}
function responderPopupCli(aceitou) {
  const modal = $("popupCli");
  try { localStorage.setItem(POPUP_CLI_CHAVE, aceitou ? "sim" : "nao"); } catch {}
  if (modal) modal.classList.remove("open");
  if (aceitou) abrirDocsCli();
}
function fecharPopupCli() { const modal = $("popupCli"); if (modal) modal.classList.remove("open"); }
// Página de Notificações nas Configurações: três interruptores
// (calendário, curiosidades, comerciais), salvos no servidor na hora.
let notifSalva = { comerciais: null, calendario: true, curiosidades: true };
function abrirNotificacoes() { $("paginaNotificacoes").classList.remove("hidden"); document.body.classList.add("pagina-aberta"); carregarNotificacoes(); }
function fecharNotificacoes() {
  const p = $("paginaNotificacoes");
  if (p) p.classList.add("hidden");
  document.body.classList.remove("pagina-aberta");
}
/* ---------- Artefato (link público #artefato=<id>) ---------- */
function artefatoIdDaUrl() {
  const h = location.hash.slice(1);
  if (!h.startsWith("artefato=")) return null;
  try { return decodeURIComponent(h.slice("artefato=".length)) || null; } catch { return null; }
}
let artefatoAtual = null; // { id, titulo, arquivos, expiraEm } do link aberto
let artefatoUrls = []; // links dos arquivos (para apagar quando sair)
function mostrarPaginaArtefato() {
  const app = $("app"); if (app) app.classList.add("hidden");
  const p = $("paginaArtefato"); if (p) p.classList.remove("hidden");
  document.body.classList.add("pagina-aberta");
}
function fecharArtefato() {
  const p = $("paginaArtefato");
  if (!p || p.classList.contains("hidden")) return;
  p.classList.add("hidden");
  const app = $("app"); if (app) app.classList.remove("hidden");
  document.body.classList.remove("pagina-aberta");
  artefatoAtual = null;
  artefatoUrls.forEach(u => { try { URL.revokeObjectURL(u); } catch {} });
  artefatoUrls = [];
}
function voltarParaChat() {
  fecharArtefato();
  if (!S.user) { location.replace(LOGIN_URL); return; }
  location.hash = CHAT_PRINCIPAL_ID;
}
async function abrirArtefato(id) {
  mostrarPaginaArtefato();
  const carregando = $("artefatoCarregando"), erro = $("artefatoErro"), frame = $("artefatoFrame"), info = $("artefatoInfo");
  if (carregando) carregando.classList.remove("hidden");
  if (erro) erro.classList.add("hidden");
  if (frame) { frame.classList.add("hidden"); frame.removeAttribute("srcdoc"); }
  if (info) info.classList.add("hidden");
  let d;
  try {
    const r = await fetch(API + "/api/artefato/" + encodeURIComponent(id));
    d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) throw new Error(d.erro || ("Erro " + r.status));
  } catch (e) {
    if (carregando) carregando.classList.add("hidden");
    if (erro) erro.classList.remove("hidden");
    const t = $("artefatoErroTexto");
    if (t) t.textContent = (e.message === "expirado") ? "Este link expirou. Peça para a IA gerar outro link." : "Não consegui abrir este artefato. O link pode estar errado ou o artefato foi apagado.";
    return;
  }
  artefatoAtual = d;
  const titulo = $("artefatoTitulo"); if (titulo) titulo.textContent = d.titulo || "Artefato";
  const val = $("artefatoValidade");
  if (val) val.textContent = d.expiraEm ? "Link válido até " + new Date(d.expiraEm).toLocaleDateString("pt-BR") : "";
  const btnRenovar = $("btnRenovarArtefato");
  if (btnRenovar) btnRenovar.classList.toggle("hidden", !S.user);
  if (info) info.classList.remove("hidden");
  renderizarArtefato(d);
}
function tipoPorExtensao(nome) {
  const n = String(nome || "").toLowerCase();
  if (n.endsWith(".html") || n.endsWith(".htm")) return "text/html";
  if (n.endsWith(".css")) return "text/css";
  if (n.endsWith(".js") || n.endsWith(".mjs")) return "text/javascript";
  if (n.endsWith(".json")) return "application/json";
  if (n.endsWith(".svg")) return "image/svg+xml";
  if (n.endsWith(".png")) return "image/png";
  if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
  if (n.endsWith(".gif")) return "image/gif";
  if (n.endsWith(".webp")) return "image/webp";
  return "text/plain";
}
// Monta o artefato para jogar: cada arquivo vira um link próprio e o
// index.html passa a apontar para eles; CSS e JS que o index não chama
// entram direto na página. O jogo roda isolado (não toca no chat).
function renderizarArtefato(d) {
  const arquivos = Array.isArray(d.arquivos) ? d.arquivos : [];
  artefatoUrls.forEach(u => { try { URL.revokeObjectURL(u); } catch {} });
  artefatoUrls = [];
  const porNome = {};
  for (const a of arquivos) {
    if (!a || !a.nome) continue;
    const url = URL.createObjectURL(new Blob([String(a.conteudo || "")], { type: tipoPorExtensao(a.nome) }));
    artefatoUrls.push(url);
    porNome[String(a.nome).toLowerCase()] = url;
    porNome[String(a.nome).split("/").pop().toLowerCase()] = url;
  }
  const indice = arquivos.find(a => a && /index\.html?$/i.test(a.nome));
  let html = "";
  if (indice) {
    html = String(indice.conteudo || "");
    html = html.replace(/(src|href)\s*=\s*(["'])([^"']+)\2/gi, (m, attr, q, alvo) => {
      const base = String(alvo).split("/").pop().split("?")[0].split("#")[0].toLowerCase();
      if (!base || /^(https?:|data:|blob:|#)/i.test(alvo)) return m;
      const url = porNome[base];
      return url ? attr + "=" + q + url + q : m;
    });
    const usado = (nome) => { const u = porNome[String(nome).toLowerCase()]; return u ? html.includes(u) : false; };
    const cssExtra = arquivos.filter(a => /\.css$/i.test(a.nome) && !usado(a.nome)).map(a => String(a.conteudo || "").replace(/<\/style/gi, "<\\/style")).join("\n");
    const jsExtra = arquivos.filter(a => /\.(js|mjs)$/i.test(a.nome) && !usado(a.nome)).map(a => String(a.conteudo || "").replace(/<\/script/gi, "<\\/script")).join("\n");
    if (cssExtra) html = html.includes("</head>") ? html.replace("</head>", "<style>\n" + cssExtra + "\n</style>\n</head>") : "<style>\n" + cssExtra + "\n</style>\n" + html;
    if (jsExtra) html = html.includes("</body>") ? html.replace("</body>", "<script>\n" + jsExtra + "\n</script>\n</body>") : html + "\n<script>\n" + jsExtra + "\n</script>\n";
  } else {
    const css = arquivos.filter(a => /\.css$/i.test(a.nome)).map(a => String(a.conteudo || "").replace(/<\/style/gi, "<\\/style")).join("\n");
    const js = arquivos.filter(a => /\.(js|mjs)$/i.test(a.nome)).map(a => String(a.conteudo || "").replace(/<\/script/gi, "<\\/script")).join("\n");
    const corpo = arquivos.find(a => /\.html?$/i.test(a.nome));
    html = "<!DOCTYPE html>\n<html lang=\"pt-BR\">\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n" + (css ? "<style>\n" + css + "\n</style>\n" : "") + "</head>\n<body>\n" + (corpo ? String(corpo.conteudo || "") : "") + (js ? "\n<script>\n" + js + "\n</script>\n" : "") + "</body>\n</html>";
  }
  const frame = $("artefatoFrame"), carregando = $("artefatoCarregando");
  if (!frame) return;
  frame.onload = () => { if (carregando) carregando.classList.add("hidden"); frame.classList.remove("hidden"); };
  frame.srcdoc = html;
  setTimeout(() => { if (carregando && !carregando.classList.contains("hidden") && frame.contentDocument && frame.contentDocument.readyState === "complete") { carregando.classList.add("hidden"); frame.classList.remove("hidden"); } }, 2000);
}
let jszipCarregando = null;
function carregarJSZip() {
  if (window.JSZip) return Promise.resolve();
  if (jszipCarregando) return jszipCarregando;
  jszipCarregando = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Não consegui carregar o gerador de ZIP."));
    document.head.appendChild(s);
  });
  return jszipCarregando;
}
async function baixarZipArtefato() {
  const a = artefatoAtual;
  if (!a || !Array.isArray(a.arquivos) || !a.arquivos.length) return;
  const btn = $("btnBaixarZip");
  if (btn) btn.disabled = true;
  try {
    await carregarJSZip();
    const zip = new JSZip();
    for (const f of a.arquivos) zip.file(f.nome, String(f.conteudo || ""));
    const blob = await zip.generateAsync({ type: "blob" });
    const nome = (String(a.titulo || "artefato").replace(/[\\/:*?"<>|]/g, "_").trim() || "artefato") + ".zip";
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = nome;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch {} }, 5000);
  } catch (e) {
    mostrarToast("Não consegui baixar o ZIP: " + (e.message || "erro"), "erro");
  } finally {
    if (btn) btn.disabled = false;
  }
}
async function renovarArtefato() {
  const a = artefatoAtual;
  if (!a || !a.id) return;
  if (!S.user) { mostrarToast("Faça login para gerar outro link.", "erro"); return; }
  const btn = $("btnRenovarArtefato");
  if (btn) btn.disabled = true;
  try {
    const d = await apiPost("/api/ia/artefatos/" + encodeURIComponent(a.id) + "/renovar", {});
    if (d && d.id) {
      history.replaceState(null, "", location.pathname + "#artefato=" + d.id);
      abrirArtefato(d.id);
      mostrarToast("Outro link gerado, válido por 15 dias.", "sucesso");
    }
  } catch (e) {
    mostrarToast(e.message || "Não consegui gerar outro link.", "erro");
  } finally {
    if (btn) btn.disabled = false;
  }
}
function rotuloNotif(btn, ligado) { if (btn) { btn.textContent = ligado ? "Ligado" : "Desligado"; btn.classList.toggle("desligado", !ligado); } }
async function carregarNotificacoes() {
  const erro = $("notifErro");
  if (erro) erro.classList.add("hidden");
  try {
    const d = await apiGet("/api/ia/notificacoes");
    notifSalva = { comerciais: d.comerciais === true ? true : (d.comerciais === false ? false : null), calendario: d.calendario !== false, curiosidades: d.curiosidades !== false };
    rotuloNotif($("btnNotifCalendario"), notifSalva.calendario);
    rotuloNotif($("btnNotifCuriosidades"), notifSalva.curiosidades);
    rotuloNotif($("btnNotifComerciais"), notifSalva.comerciais === true);
  } catch (e) {
    if (erro) { erro.textContent = "Não consegui carregar as notificações: " + erroAmigavel(e); erro.classList.remove("hidden"); }
  }
}
async function alternarNotificacao(chave, btn) {
  const atual = chave === "comerciais" ? (notifSalva.comerciais === true) : !!notifSalva[chave];
  const novo = !atual;
  const estado = $("notifEstado"), erro = $("notifErro");
  if (erro) erro.classList.add("hidden");
  if (estado) estado.textContent = "Salvando…";
  if (btn) btn.disabled = true;
  try {
    const corpo = {}; corpo[chave] = novo;
    const d = await apiPost("/api/ia/notificacoes", corpo);
    notifSalva = { comerciais: d.comerciais === true ? true : (d.comerciais === false ? false : null), calendario: d.calendario !== false, curiosidades: d.curiosidades !== false };
    rotuloNotif($("btnNotifCalendario"), notifSalva.calendario);
    rotuloNotif($("btnNotifCuriosidades"), notifSalva.curiosidades);
    rotuloNotif($("btnNotifComerciais"), notifSalva.comerciais === true);
    if (estado) estado.textContent = "Salvo ✓";
  } catch (e) {
    rotuloNotif(btn, atual);
    if (erro) { erro.textContent = "Não consegui salvar: " + erroAmigavel(e); erro.classList.remove("hidden"); }
    if (estado) estado.textContent = "";
  } finally { if (btn) btn.disabled = false; }
}
/* ---------- Seletor próprio (dropdown do app, não o nativo) ---------- */
// Substitui o <select> nativo: o botão mostra o valor atual e o painel
// abre com as opções no visual do app. Expõe .value (getter/setter),
// .onchange, .setOpcoes(lista) e .setValor(v) para o código existente
// continuar funcionando como se fosse um <select>. O valor mudado pelo
// código NÃO dispara onchange (igual ao <select> nativo); só a escolha
// do usuário dispara.
let seletorAberto = null;
function fecharSeletores() {
  if (seletorAberto) {
    seletorAberto.classList.remove("aberto");
    const p = seletorAberto.querySelector(".sel-opcoes");
    if (p) p.hidden = true;
    seletorAberto = null;
  }
}
document.addEventListener("click", (e) => {
  if (seletorAberto && !seletorAberto.contains(e.target)) fecharSeletores();
});
function criarSeletor(el, opcoes, valorInicial, aoMudar) {
  if (!el || el._seletor) return el;
  const botao = el.querySelector(".sel-botao");
  const texto = el.querySelector(".sel-texto");
  const painel = el.querySelector(".sel-opcoes");
  if (!botao || !texto || !painel) return el;
  let lista = Array.isArray(opcoes) ? opcoes : [];
  let valor = valorInicial !== undefined && valorInicial !== null ? String(valorInicial) : (lista.length ? String(lista[0].value) : "");
  let mudar = typeof aoMudar === "function" ? aoMudar : null;
  function rotulo(v) {
    const o = lista.find(x => String(x.value) === String(v));
    return o ? o.label : String(v);
  }
  function atualizar() {
    texto.textContent = rotulo(valor);
    painel.querySelectorAll(".sel-opcao").forEach(b => b.classList.toggle("ativa", String(b.dataset.value) === String(valor)));
  }
  function montarOpcoes() {
    painel.replaceChildren();
    for (const o of lista) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sel-opcao";
      b.dataset.value = String(o.value);
      b.textContent = o.label;
      b.onclick = (e) => {
        e.stopPropagation();
        const novo = String(o.value);
        const mudou = novo !== String(valor);
        valor = novo;
        atualizar();
        fecharSeletores();
        if (mudou && mudar) mudar.call(el);
      };
      painel.appendChild(b);
    }
    atualizar();
  }
  botao.addEventListener("click", (e) => {
    e.stopPropagation();
    if (botao.disabled) return;
    if (seletorAberto === el) { fecharSeletores(); return; }
    fecharSeletores();
    painel.hidden = false;
    el.classList.add("aberto");
    // Abre para cima se não couber embaixo.
    const r = botao.getBoundingClientRect();
    const altura = Math.min(220, painel.scrollHeight || 220);
    painel.classList.toggle("para-cima", (window.innerHeight - r.bottom) < altura + 8 && r.top > altura);
    seletorAberto = el;
  });
  Object.defineProperty(el, "value", {
    get: () => valor,
    set: (v) => { valor = v == null ? "" : String(v); atualizar(); }
  });
  Object.defineProperty(el, "onchange", {
    get: () => mudar,
    set: (fn) => { mudar = typeof fn === "function" ? fn : null; }
  });
  Object.defineProperty(el, "disabled", {
    get: () => botao.disabled,
    set: (d) => { botao.disabled = !!d; }
  });
  el.setOpcoes = (novas) => { lista = Array.isArray(novas) ? novas : []; montarOpcoes(); };
  el.setValor = (v) => { valor = v == null ? "" : String(v); atualizar(); };
  el._seletor = true;
  montarOpcoes();
  return el;
}
async function carregarConfig() {
  const sel = $("selFuso");
  const estado = $("cfgEstado");
  const erro = $("cfgErro");
  if (erro) erro.classList.add("hidden");
  if (estado) estado.textContent = "Carregando…";
  let salvo = null, fusos = [];
  try { const d = await apiGet("/api/ia/fuso-horario"); salvo = d.fuso || null; } catch (e) {}
  try {
    const d = await apiGet("/api/ia/fusos");
    fusos = Array.isArray(d.fusos) ? d.fusos : [];
  } catch (e) {}
  if (!fusos.length) {
    try { fusos = Intl.supportedValuesOf("timeZone"); } catch { fusos = ["America/Sao_Paulo"]; }
  }
  if (sel) {
    if (typeof sel.setOpcoes === "function") sel.setOpcoes(fusos.map(f => ({ value: f, label: f })));
    sel.value = salvo || "America/Sao_Paulo";
  }
  const atual = (sel && sel.value) || salvo || "America/Sao_Paulo";
  iniciarRelogioConfig(atual);
  if (estado) estado.textContent = "";
  if (sel) sel.onchange = async () => {
    const novo = sel.value;
    const antigo = salvo || "America/Sao_Paulo";
    sel.disabled = true;
    if (estado) estado.textContent = "Salvando…";
    try {
      const d = await apiPost("/api/ia/fuso-horario", { fuso: novo });
      salvo = d.fuso || novo;
      iniciarRelogioConfig(salvo);
      if (estado) estado.textContent = "Salvo ✓";
      mostrarToast("Fuso horário salvo: " + salvo + ".", "sucesso");
    } catch (e) {
      sel.value = antigo;
      if (erro) { erro.textContent = "Não consegui salvar o fuso horário: " + erroAmigavel(e); erro.classList.remove("hidden"); }
      if (estado) estado.textContent = "";
    } finally { sel.disabled = false; }
  };
  // Carteiras: mostra o cartão salvo (marca + final, nunca o número).
  // O token do cartão fica guardado no Stripe (save_default_payment_method),
  // não nesta página; a busca não trava a abertura das Configurações.
  carregarCarteiras();
}

// Carteiras: mostra o cartão salvo no Stripe (marca + final, nunca o número)
// da primeira assinatura ativa/paga que tiver um cartão.
async function carregarCarteiras() {
  const sub = $("carteirasSub");
  if (!sub) return;
  sub.textContent = "Carregando…";
  try {
    const d = await apiGet("/?api=list-subscriptions");
    const lista = (d.assinaturas || []).filter(a => a.ativo || a.pago);
    for (const a of lista) {
      try {
        const det = await apiGet("/?api=subscription-details&id=" + encodeURIComponent(a.id));
        const pm = det && det.assinatura && det.assinatura.payment_method;
        if (pm && pm.card) {
          sub.textContent = "Cartão salvo: " + (pm.card.brand || "") + " •••• " + (pm.card.last4 || "");
          return;
        }
      } catch (e) { /* tenta a próxima assinatura */ }
    }
    sub.textContent = "Nenhum cartão salvo.";
  } catch (e) {
    sub.textContent = "Cartões salvos e assinaturas.";
  }
}

function abrirMenu() { destravarSeTravado(); $("app").classList.add("menu-open"); }
function fecharMenu() { $("app").classList.remove("menu-open"); }

// O cartão do chat principal fica ativo quando ele é o chat aberto.
function atualizarChatPrincipal() {
  const b = $("btnChatPrincipal");
  if (!b) return;
  b.classList.toggle("active", S.chatId === CHAT_PRINCIPAL_ID);
}

function chatIdDaUrl() { return decodeURIComponent(location.hash.slice(1)) || null; }
function setHash(id) {
  history.replaceState(null, "", location.pathname + location.search + (id ? "#" + encodeURIComponent(id) : ""));
  atualizarTopo();
  if (EM_IFRAME && id) {
    try { window.parent.postMessage({ type: "kloewa-ia-chatId", chatId: id }, "*"); } catch {}
  }
}
function atualizarTopo() {
  const c = S.chats.find(x => x.id === S.chatId);
  $("chatTitle").textContent = S.chatId ? (c?.title || S.localTitle || (S.carregandoChat ? "Carregando o chat…" : "Conversa")) : "Nova conversa";
  atualizarChatPrincipal();
  const tag = $("chatIdTag");
  if (S.chatId) {
    tag.textContent = "#" + S.chatId.slice(0, 8);
    tag.title = S.chatId;
    tag.classList.remove("hidden");
  } else {
    tag.classList.add("hidden");
  }
}

/* ---------- Toasts (sucesso / erro das operações do menu) ---------- */
function mostrarToast(texto, tipo) {
  const wrap = $("toastWrap");
  if (!wrap) return;
  const t = el("div", "toast" + (tipo === "erro" ? " toast-erro" : tipo === "sucesso" ? " toast-sucesso" : ""));
  t.textContent = texto;
  wrap.appendChild(t);
  requestAnimationFrame(() => t.classList.add("show"));
  setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 300);
  }, 4200);
}

/* ---------- Modal de confirmação (apagar) ---------- */
// Abre o modal e resolve true quando o usuário confirma, false quando
// cancela (botão Cancelar, fundo ou Escape). O modal NÃO fecha sozinho
// na confirmação: quem chamou decide quando fechar, para poder manter
// o carregamento visível enquanto o backend processa.
let confirmResolver = null;
function abrirConfirmacaoApagar(itens) {
  const modal = $("confirmModal");
  if (!modal || !$("confirmTitulo")) {
    // HTML antigo em cache sem o modal: confirma do jeito antigo, sem
    // travar o resto. Com o HTML novo, esse caminho nunca acontece.
    return Promise.resolve(confirm(itens.length === 1
      ? "Apagar esta conversa? Essa ação não pode ser desfeita."
      : "Apagar " + itens.length + " conversas? Essa ação não pode ser desfeita."));
  }
  $("confirmTitulo").textContent = itens.length === 1 ? "Apagar esta conversa?" : "Apagar " + itens.length + " conversas?";
  $("confirmTexto").textContent = itens.length === 1
    ? "Essa ação não pode ser desfeita."
    : "Essas conversas serão apagadas e a ação não pode ser desfeita.";
  const lista = $("confirmLista");
  lista.replaceChildren();
  for (const it of itens.slice(0, 3)) lista.appendChild(el("li", "", it.title || "Conversa"));
  if (itens.length > 3) lista.appendChild(el("li", "confirm-mais", "e mais " + (itens.length - 3) + "…"));
  // Na reabertura para tentar de novo, o erro da falha anterior fica
  // visível; só limpa quando o modal estava fechado.
  if (!$("confirmModal").classList.contains("open")) mostrarErroConfirm(null);
  setConfirmApagando(false);
  $("confirmModal").classList.add("open");
  return new Promise((resolve) => { confirmResolver = resolve; });
}
function fecharModalConfirmacao() {
  const m = $("confirmModal");
  if (m) m.classList.remove("open");
  confirmResolver = null;
}
function cancelarConfirmacao() {
  if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(false); }
  fecharModalConfirmacao();
}
function confirmarConfirmacao() {
  if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(true); }
  // O modal continua aberto: quem chamou mostra o carregamento nele e
  // fecha (ou mostra o erro) quando o backend responder.
}
function setConfirmApagando(apagando) {
  const btn = $("btnConfirmApagar");
  const btnCancelar = $("btnConfirmCancelar");
  if (btnCancelar) btnCancelar.disabled = apagando;
  if (!btn) return;
  btn.disabled = apagando;
  btn.innerHTML = apagando ? '<span class="spin"></span> Apagando…' : "Apagar";
}
function mostrarErroConfirm(texto) {
  const e = $("confirmErro");
  if (!e) return;
  if (!texto) { e.classList.add("hidden"); e.textContent = ""; return; }
  e.textContent = texto;
  e.classList.remove("hidden");
}

/* ---------- Cache local (localStorage) ---------- */
// Abre na hora com o que já tem salvo e busca o novo da API em segundo
// plano; quando a API responde, a tela passa a mostrar o dado novo.
const CACHE_CHAVE = "kloewa_ia_cache_v1";
// Super Flash: modo rápido da IA (resposta quase instantânea). Guardado
// no aparelho, vale para todas as conversas até desligar.

// Identifica este aparelho (um id só dele, guardado no aparelho): serve
// para o aparelho ignorar as próprias mensagens que voltam pelo SSE.
// (O nome é deviceId de propósito: o servidor já usa "clientId" como
// chave anti-duplicata da tarefa, e um id igual em toda mensagem faria
// a segunda mensagem em diante ser tratada como duplicata da primeira.)
const DISPOSITIVO_CHAVE = "kloewa_dispositivo";
function deviceId() {
  try {
    let id = localStorage.getItem(DISPOSITIVO_CHAVE);
    if (!id) {
      id = "d-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(DISPOSITIVO_CHAVE, id);
    }
    return id;
  } catch { return "d-sessao"; }
}

// Resposta da IA que veio de outro aparelho na mesma conta: mostra na
// tela em tempo real, como uma resposta normal (um balão por tarefa).
// É assim que a mensagem continua no outro aparelho mesmo que o aparelho
// que enviou saia do ar — a tarefa roda no servidor, não no aparelho.
const remoto = {};
// Balões das respostas que estão sendo geradas agora, por mensagem de
// usuário (a chave é o objeto da mensagem em S.messages): o re-render
// da tela (replaceChildren) tira o balão do ar, e o registro põe ele
// de volta no lugar certo — depois da pergunta dele, não no fim.
const bolhasAoVivo = new Map();
function mostrarRespostaRemota(ev, obj, tid) {
  if (!obj || !tid) return;
  if (ev === "delta") {
    let r = remoto[tid];
    if (!r) {
      const msgDiv = el("div", "ia-msg assistant");
      $("messages").appendChild(msgDiv);
      r = remoto[tid] = { msgDiv, full: "" };
    }
    const estavaNoFim = pertoDoFim($("messages"));
    r.full += obj.text || "";
    renderConteudoIA(r.msgDiv, r.full);
    if (estavaNoFim) $("messages").scrollTop = $("messages").scrollHeight;
  } else if (ev === "nova_resposta") {
    // Segunda resposta da mesma pergunta num outro aparelho: fecha o
    // balão atual e o próximo delta abre outro.
    const r = remoto[tid];
    if (r) {
      if (r.full) S.messages.push({ role: "assistant", content: limparTextoIA(r.full), ts: Date.now() });
      delete remoto[tid];
    }
  } else if (ev === "step") {
    if (!S.sending) { $("stepsTxt").textContent = obj.text || ""; mostrarDigitando(); }
  } else if (ev === "done") {
    const r = remoto[tid];
    if (r) {
      if (r.full) {
        S.messages.push({ role: "assistant", content: limparTextoIA(r.full), ts: Date.now() });
        // Reconstrói para o botão de copiar aparecer na resposta remota —
        // só se este aparelho não estiver enviando (senão apagaria o balão
        // da resposta que está chegando ao vivo).
        if (!S.sending) renderMensagens();
      }
      delete remoto[tid];
    }
    if (!S.sending) { removerDigitando(); if (!S.statusFixo) $("stepsTxt").textContent = ""; }
  } else if (ev === "error") {
    const r = remoto[tid];
    if (r) {
      if (r.full) S.messages.push({ role: "assistant", content: limparTextoIA(r.full), ts: Date.now() });
      delete remoto[tid];
    }
    if (!S.sending) addMensagem("assistant", "Erro: " + (obj.erro || "falhou"));
  }
}

// Abre o SSE do chat com tentativas: na abertura pela URL o token pode
// demorar ou a rede falhar, e sem isso a página fica no "carregando"
// sem conectar de verdade.
async function abrirStreamChatComTentativas(chatId, tentativas) {
  for (let i = 0; i < (tentativas || 3); i++) {
    if (S.chatId !== chatId) return;
    try {
      const tk = await token();
      if (tk && S.chatId === chatId) {
        await abrirStreamChat(chatId, tk);
        if (streamChatId === chatId && streamChatLeitor) return;
      }
    } catch {}
    if (S.chatId !== chatId) return;
    await new Promise(r => setTimeout(r, 1500));
  }
}

// ---------- SSE único do chat ----------
// Um só SSE por chat: abre quando a conversa começa e fica aberto.
// Cada mensagem manda um POST (que só cria a tarefa) e a resposta volta
// por este SSE, como uma nova mensagem no mesmo chat — sem abrir outro SSE.
let streamChatId = null;       // chatId do SSE aberto
let streamChatLeitor = null;   // leitor do SSE do chat
let streamChatBuf = "";        // resto do SSE ainda sem "\n\n"
// Respostas em paralelo: um stream por tarefa, achado pelo taskId que o
// SSE único do chat traz em cada evento. O último stream aberto serve
// de destino para eventos sem taskId (ex.: o replay de uma tarefa
// rodando quando o SSE reconecta).
const streamsPorTarefa = new Map(); // taskId -> controlador do stream
const tarefasLocais = new Set();    // taskIds dos envios deste aparelho
let ultimoStreamLocal = null;       // controlador do envio mais recente
let streamChatAbrindo = null;  // promessa da abertura em andamento

function fecharStreamChat() {
  try { streamChatLeitor && streamChatLeitor.cancel(); } catch {}
  streamChatLeitor = null; streamChatId = null; streamChatBuf = "";
}

// Abre o SSE do chat (se já estiver aberto para este chat, não faz nada).
// Resolve quando o SSE está aberto; o loop que lê os eventos roda em
// segundo plano e repassa cada evento cru para o stream da resposta atual.
async function abrirStreamChat(chatId, tokenid) {
  if (!chatId || !tokenid) return;
  if (streamChatId === chatId && streamChatLeitor) return;
  if (streamChatAbrindo) return streamChatAbrindo;
  fecharStreamChat();
  streamChatId = chatId;
  streamChatBuf = "";
  const enc = new TextEncoder();
  streamChatAbrindo = (async () => {
    let resp;
    try {
      resp = await fetch(`${API}/api/ia/chat/stream?chatId=${encodeURIComponent(chatId)}&tokenid=${encodeURIComponent(tokenid)}`);
    } catch { streamChatId = null; streamChatAbrindo = null; return; }
    if (!resp.ok || !resp.body) { streamChatId = null; streamChatAbrindo = null; return; }
    const leitor = resp.body.getReader();
    streamChatLeitor = leitor;
    streamChatAbrindo = null;
    (async () => {
      const dec = new TextDecoder();
      try {
        while (true) {
          const { done, value } = await leitor.read();
          if (done) break;
          streamChatBuf += dec.decode(value, { stream: true });
          const blocos = streamChatBuf.split("\n\n");
          streamChatBuf = blocos.pop() || "";
          for (const bl of blocos) {
            if (!bl.trim() || bl.startsWith(":")) continue;
            // Só repassa eventos da resposta atual (outra tarefa do mesmo
            // chat, ex.: um agendamento, não entra na mensagem).
            let tid = null, ev = "", obj = null;
            for (const l of bl.split("\n")) {
              if (l.startsWith("event: ")) ev = l.slice(7).trim();
              else if (l.startsWith("data: ")) {
                try { obj = JSON.parse(l.slice(6)); if (obj && obj.taskId) tid = obj.taskId; } catch {}
              }
            }
            // O servidor avisou que o chat mudou: atualiza a lista.
            if (ev === "chatAtualizado") {
              carregarChats();
              continue;
            }
            // Mensagem enviada por outro aparelho na mesma conta: aparece
            // na tela na hora. A do próprio aparelho é ignorada (já está
            // na tela) — pelo id do aparelho, não pelo taskId, porque o
            // evento chega antes do POST voltar com o taskId.
            if (ev === "user") {
              if (obj && obj.text && S.chatId === streamChatId) {
                const minha = (obj.deviceId && obj.deviceId === deviceId()) || (tid && tarefasLocais.has(tid));
                if (!minha) addMensagem("user", obj.text);
              }
              continue;
            }
            // Evento da resposta que este aparelho está esperando: vai para
            // o stream daquela tarefa (o bloco de envio lê dele). Sem
            // taskId, vai para o envio mais recente — é o caso do replay
            // quando o SSE reconecta (o servidor manda o resultado da
            // tarefa que está rodando, sem o id junto).
            const atual = (tid && streamsPorTarefa.get(tid)) || (!tid ? ultimoStreamLocal : null);
            if (atual) {
              try { atual.enqueue(enc.encode(bl + "\n\n")); } catch {}
              // "done" fecha a resposta daquela tarefa (o SSE do chat fica aberto).
              if (ev === "done") {
                try { atual.close(); } catch {}
                if (tid) { streamsPorTarefa.delete(tid); tarefasLocais.delete(tid); }
                if (ultimoStreamLocal === atual) ultimoStreamLocal = streamsPorTarefa.size ? [...streamsPorTarefa.values()].pop() : null;
              }
              continue;
            }
            if (!tid) continue;
            // Evento de outra tarefa no mesmo chat (outro aparelho): mostra
            // a resposta dele na tela, em tempo real.
            if (S.chatId === streamChatId) mostrarRespostaRemota(ev, obj, tid);
          }
        }
      } catch {}
      const eraAtual = streamChatLeitor === leitor;
      if (eraAtual) { streamChatLeitor = null; streamChatId = null; }
      // O SSE caiu sozinho (não foi um fechar de propósito): reabre para
      // o tempo real não morrer no meio da conversa.
      if (eraAtual && S.chatId) {
        const cid = S.chatId;
        setTimeout(() => { if (S.chatId === cid && !streamChatLeitor) abrirStreamChatComTentativas(cid, 3); }, 2000);
      }
    })();
  })();
  return streamChatAbrindo;
}

// Envia a mensagem: garante o SSE único do chat aberto, manda o POST
// (que só cria a tarefa) e devolve um stream com a resposta que chega
// pelo SSE do chat — o bloco de envio lê dele como antes.
async function enviarChat(tokenid, body, signal) {
  const chatId = body.chatId || S.chatId;
  if (chatId) await abrirStreamChat(chatId, tokenid);
  let controlador = null;
  const stream = new ReadableStream({ start(c) { controlador = c; } });
  let taskId = null;
  // Tira este envio do roteamento (mapa e último stream) quando ele
  // acaba ou é parado — os eventos dele depois disso viram "resposta
  // remota", como já acontecia ao parar uma tarefa só.
  const tirar = () => {
    if (taskId) { streamsPorTarefa.delete(taskId); tarefasLocais.delete(taskId); }
    if (ultimoStreamLocal === controlador) ultimoStreamLocal = streamsPorTarefa.size ? [...streamsPorTarefa.values()].pop() : null;
  };
  ultimoStreamLocal = controlador;
  const aoAbortar = () => {
    tirar();
    if (controlador) { const c = controlador; controlador = null; try { c.error(new DOMException("Abortado", "AbortError")); } catch {} }
  };
  if (signal) {
    if (signal.aborted) { aoAbortar(); throw new DOMException("Abortado", "AbortError"); }
    signal.addEventListener("abort", aoAbortar, { once: true });
  }
  const resp = await fetch(`${API}/api/ia/chat?tokenid=${encodeURIComponent(tokenid)}`, {
    method: "POST", headers: JSON_H,
    body: JSON.stringify({ ...body, streamChat: true, deviceId: deviceId() }),
    signal
  });
  if (!resp.ok) {
    if (signal) signal.removeEventListener("abort", aoAbortar);
    tirar();
    try { controlador.error(new Error("HTTP " + resp.status)); } catch {}
    return { ok: false, status: resp.status, body: null, json: async () => { try { return await resp.json(); } catch { return { erro: "Erro " + resp.status }; } } };
  }
  try { const j = await resp.json(); if (j && j.taskId) taskId = j.taskId; } catch {}
  if (taskId) { streamsPorTarefa.set(taskId, controlador); tarefasLocais.add(taskId); }
  // NAO tira o ouvinte de abort aqui: o botao Parar precisa dele depois
  // do POST (o POST so cria a tarefa; a resposta chega pelo SSE do chat
  // e o abort e o que erra este stream e destrava a tela). O ouvinte e
  // { once: true }, entao some sozinho quando disparar.
  return { ok: true, status: 200, body: stream, json: async () => ({}) };
}


function lerCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_CHAVE) || "null");
    return c && typeof c === "object" ? c : {};
  } catch { return {}; }
}
function salvarCache(c) {
  try { localStorage.setItem(CACHE_CHAVE, JSON.stringify(c)); } catch {}
}
function cacheAtualizar(patch) {
  const c = lerCache();
  Object.assign(c, patch);
  salvarCache(c);
}

/* ---------- Aviso ao pai (widget) ---------- */
function avisarPai(tipo, extra) {
  if (!EM_IFRAME) return;
  try { window.parent.postMessage({ type: tipo, ...(extra || {}) }, "*"); } catch {}
}

/* ---------- API ---------- */
async function token() {
  if (!auth.currentUser) throw new Error("Sessão expirada");
  // O getIdToken pode travar (renovação do token presa na rede) e
  // travar a página no "carregando" para sempre, porque o apiGet só
  // cria o timeout DEPOIS do token. Limita a espera a 10s: se travar,
  // o erro cai no retry do abrirChat / carregarChats em vez de travar
  // a tela.
  return await Promise.race([
    auth.currentUser.getIdToken(),
    new Promise((_, rej) => setTimeout(() => rej(new Error("Tempo esgotado ao renovar a sessão")), 10000))
  ]);
}
const JSON_H = { "Content-Type": "application/json" };

async function apiGet(path) {
  const q = new URLSearchParams({ tokenid: await token() });
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  let r;
  try {
    r = await fetch(API + path + (path.includes("?") ? "&" : "?") + q, { signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}
async function apiPatch(path, body) {
  const q = new URLSearchParams({ tokenid: await token() });
  const r = await fetch(API + path + (path.includes("?") ? "&" : "?") + q, { method: "PATCH", headers: JSON_H, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}
async function apiDelete(path) {
  const q = new URLSearchParams({ tokenid: await token() });
  const r = await fetch(API + path + (path.includes("?") ? "&" : "?") + q, { method: "DELETE" });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}
async function apiPost(path, body) {
  const tk = await token();
  const q = new URLSearchParams({ tokenid: tk });
  const r = await fetch(API + path + (path.includes("?") ? "&" : "?") + q, { method: "POST", headers: JSON_H, body: JSON.stringify({ tokenid: tk, ...(body || {}) }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.erro || d.error || "Erro " + r.status);
  return d;
}

/* ---------- Markdown seguro ---------- */
const EXT_RE = "txt|md|html?|css|js|mjs|json|csv|pdf|docx?|xlsx?|pptx?|png|jpe?g|gif|webp|svg|zip|py|xml|yaml|yml|sql|log";
const INLINE_SRC =
  "(`[^`\\n]+`)" +
  "|(\\*\\*[^*\\n]+?\\*\\*|__[^_\\n]+?__)" +
  "|(\\*[^*\\s][^*\\n]*?\\*|(?<![\\p{L}\\p{N}_])_[^_\\s][^_\\n]*?_(?![\\p{L}\\p{N}_]))" +
  "|(~~[^~\\n]+?~~)" +
  "|(\\[[^\\]\\n]+\\]\\((https?:\\/\\/[^\\s)]+)\\))" +
  "|(https?:\\/\\/[^\\s<]+[^\\s<.,;:!?)\\]])" +
  "|((?<![\\p{L}\\p{N}_./-])[\\p{L}\\p{N}_-]+(?:[\\/.][\\p{L}\\p{N}_-]+)*\\.(?:" + EXT_RE + ")(?![\\p{L}\\p{N}_]))";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function linkEl(url, label) {
  const a = el("a");
  a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
  a.textContent = label;
  return a;
}
function inline(text, parent) {
  const re = new RegExp(INLINE_SRC, "giu");
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
    last = m.index + m[0].length;
    let node;
    if (m[1]) { node = el("code", "md-code", m[1].slice(1, -1)); }
    else if (m[2]) { node = el("strong"); inline(m[2].slice(2, -2), node); }
    else if (m[3]) { node = el("em"); inline(m[3].slice(1, -1), node); }
    else if (m[4]) { node = el("del"); inline(m[4].slice(2, -2), node); }
    else if (m[5]) { node = linkEl(m[6], m[5].slice(1, m[5].lastIndexOf("]("))); }
    else if (m[7]) { node = linkEl(m[7], m[7]); }
    else { node = el("span", "md-file", m[8]); }
    parent.appendChild(node);
    if (m[0].length === 0) re.lastIndex++;
  }
  if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
}
function inlineLines(text, parent) {
  text.split("\n").forEach((p, idx) => { if (idx) parent.appendChild(el("br")); inline(p, parent); });
}
function codeBlock(lang, code) {
  const wrap = el("div", "md-pre");
  const head = el("div", "md-pre-head");
  head.appendChild(el("span", null, lang || "código"));
  const btn = el("button", "md-copy", "Copiar");
  btn.type = "button";
  btn.onclick = async () => {
    try { await navigator.clipboard.writeText(code); btn.textContent = "Copiado ✓"; }
    catch { btn.textContent = "Não copiou"; }
    setTimeout(() => { btn.textContent = "Copiar"; }, 1500);
  };
  head.appendChild(btn);
  const pre = el("pre");
  pre.appendChild(el("code", null, code));
  wrap.appendChild(head);
  wrap.appendChild(pre);
  return wrap;
}

const RE_FENCE = /^\s*```\s*([\w+#.-]*)\s*$/;
const RE_HEAD = /^(#{1,6})\s+(.*)$/;
const RE_HR = /^\s*([-*_])(\s*\1){2,}\s*$/;
const RE_LI = /^(\s*)([-*+]|\d+[.)-])\s+(.*)$/;
const RE_QUOTE = /^\s*>\s?(.*)$/;
const RE_TSEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function ehInicioBloco(line, next) {
  return RE_FENCE.test(line) || RE_HEAD.test(line) || RE_HR.test(line) || RE_LI.test(line) ||
    RE_QUOTE.test(line) || (line.includes("|") && next !== undefined && RE_TSEP.test(next));
}
function celulas(row) {
  let r = row.trim();
  if (r.startsWith("|")) r = r.slice(1);
  if (r.endsWith("|")) r = r.slice(0, -1);
  return r.split("|").map(c => c.trim());
}
function montarListas(items) {
  const roots = [], stack = [];
  for (const it of items) {
    while (stack.length && it.indent < stack[stack.length - 1].indent) stack.pop();
    let top = stack[stack.length - 1];
    if (!top || it.indent > top.indent) {
      const lista = el(it.ordered ? "ol" : "ul");
      if (it.ordered && it.num > 1) lista.start = it.num;
      if (top && top.lastLi) top.lastLi.appendChild(lista); else roots.push(lista);
      top = { indent: it.indent, el: lista, lastLi: null };
      stack.push(top);
    }
    const li = el("li");
    inlineLines(it.text, li);
    top.el.appendChild(li);
    top.lastLi = li;
  }
  return roots;
}
function renderMarkdown(src) {
  const frag = document.createDocumentFragment();
  const lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    let m = line.match(RE_FENCE);
    if (m) {
      const code = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) { code.push(lines[i]); i++; }
      i++;
      frag.appendChild(codeBlock(m[1], code.join("\n")));
      continue;
    }
    if (!line.trim()) { i++; continue; }
    m = line.match(RE_HEAD);
    if (m) {
      const h = el("h" + Math.min(m[1].length, 4));
      inline(m[2].replace(/\s+#+\s*$/, ""), h);
      frag.appendChild(h);
      i++;
      continue;
    }
    if (RE_HR.test(line)) { frag.appendChild(el("hr")); i++; continue; }
    if (line.includes("|") && i + 1 < lines.length && RE_TSEP.test(lines[i + 1])) {
      const wrap = el("div", "md-table-wrap");
      const table = el("table");
      const thead = el("thead"), trh = el("tr");
      for (const c of celulas(line)) { const th = el("th"); inline(c, th); trh.appendChild(th); }
      thead.appendChild(trh);
      table.appendChild(thead);
      const tbody = el("tbody");
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        const tr = el("tr");
        for (const c of celulas(lines[i])) { const td = el("td"); inline(c, td); tr.appendChild(td); }
        tbody.appendChild(tr);
        i++;
      }
      table.appendChild(tbody);
      wrap.appendChild(table);
      frag.appendChild(wrap);
      continue;
    }
    if (RE_QUOTE.test(line)) {
      const inner = [];
      while (i < lines.length && RE_QUOTE.test(lines[i])) { inner.push(lines[i].match(RE_QUOTE)[1]); i++; }
      const bq = el("blockquote");
      bq.appendChild(renderMarkdown(inner.join("\n")));
      frag.appendChild(bq);
      continue;
    }
    if (RE_LI.test(line)) {
      const items = [];
      while (i < lines.length) {
        const lm = lines[i].match(RE_LI);
        if (lm) {
          items.push({ indent: lm[1].replace(/\t/g, "    ").length, ordered: /\d/.test(lm[2]), num: parseInt(lm[2], 10) || 1, text: lm[3] });
          i++;
          continue;
        }
        if (!lines[i].trim()) {
          let j = i;
          while (j < lines.length && !lines[j].trim()) j++;
          if (items.length && j < lines.length && RE_LI.test(lines[j])) { i = j; continue; }
          break;
        }
        if (items.length && /^\s{2,}\S/.test(lines[i]) && !RE_FENCE.test(lines[i])) {
          items[items.length - 1].text += "\n" + lines[i].trim();
          i++;
          continue;
        }
        break;
      }
      for (const l of montarListas(items)) frag.appendChild(l);
      continue;
    }
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !ehInicioBloco(lines[i], lines[i + 1])) { buf.push(lines[i]); i++; }
    const p = el("p");
    inlineLines(buf.join("\n"), p);
    frag.appendChild(p);
  }
  return frag;
}

/* ---------- Marcadores [IMAGE]/[CODE]/[HTML]/[FILE] ---------- */
const MARCADOR_RE = /\[(IMAGE|CODE|HTML|FILE|LINKS|CLIMA|PERMISSAO)\]\n([\s\S]*?)\n\[\/\1\]/g;

function parseMarcadores(texto) {
  const partes = [];
  let last = 0, m;
  MARCADOR_RE.lastIndex = 0;
  while ((m = MARCADOR_RE.exec(texto))) {
    if (m.index > last) partes.push({ tipo: "texto", conteudo: texto.slice(last, m.index) });
    let payload = null;
    try { payload = JSON.parse(m[2]); } catch {}
    if (payload && typeof payload === "object") partes.push({ tipo: m[1], payload });
    else partes.push({ tipo: "texto", conteudo: m[0] });
    last = m.index + m[0].length;
  }
  if (last < texto.length) partes.push({ tipo: "texto", conteudo: texto.slice(last) });
  return partes;
}

const cacheBlobs = new Map();
function blobAutenticado(url) {
  let alvo;
  try { alvo = new URL(url, API); } catch { return Promise.reject(new Error("Endereço inválido")); }
  if (alvo.origin !== new URL(API).origin) return Promise.reject(new Error("Endereço não permitido"));
  if (!cacheBlobs.has(alvo.href)) {
    const p = (async () => {
      const u = new URL(alvo.href);
      u.searchParams.set("tokenid", await token());
      const r = await fetch(u);
      if (!r.ok) throw new Error("Erro " + r.status);
      return await r.blob();
    })();
    p.catch(() => cacheBlobs.delete(alvo.href));
    cacheBlobs.set(alvo.href, p);
  }
  return cacheBlobs.get(alvo.href);
}

/* ---------- Viewer React ---------- */
let viewerRoot = null;

function abrirViewerReact(url, nome, tipo) {
  fecharViewerReact();
  const container = document.createElement("div");
  container.id = "viewer-react-container";
  const btnFechar = document.createElement("button");
  btnFechar.className = "viewer-fechar";
  btnFechar.innerHTML = ICONS.close;
  btnFechar.title = "Fechar";
  btnFechar.onclick = fecharViewerReact;
  container.appendChild(btnFechar);
  const reactContainer = document.createElement("div");
  reactContainer.id = "viewer-react-root";
  container.appendChild(reactContainer);
  document.body.appendChild(container);

  if (window.__KloewaViewer && window.ReactDOM && window.React) {
    try {
      const root = ReactDOM.createRoot(reactContainer);
      root.render(React.createElement(window.__KloewaViewer, { url, name: nome, type: tipo, onClose: fecharViewerReact }));
      viewerRoot = root;
      return;
    } catch (e) {
      console.warn("[Kloewa] Erro ao usar Viewer React:", e);
    }
  }
  renderViewerFallback(reactContainer, url, nome, tipo);
}

function renderViewerFallback(container, url, nome, tipo) {
  container.innerHTML = "";
  if (tipo === "image" || /\.(png|jpe?g|gif|webp|svg)$/i.test(nome)) {
    const img = document.createElement("img");
    img.src = url;
    img.alt = nome;
    img.style.cssText = "width:100%;height:100%;object-fit:contain;border-radius:12px;background:#0a0e1a;";
    container.appendChild(img);
  } else if (tipo === "html") {
    const iframe = document.createElement("iframe");
    iframe.src = url;
    iframe.style.cssText = "width:100%;height:100%;border:none;border-radius:12px;background:#fff;";
    iframe.setAttribute("sandbox", "allow-scripts");
    container.appendChild(iframe);
  } else if (tipo === "code") {
    const pre = document.createElement("pre");
    pre.style.cssText = "width:100%;height:100%;margin:0;padding:20px;overflow:auto;background:#0b1020;color:#d6e2ff;font-family:ui-monospace,Consolas,monospace;font-size:.85rem;line-height:1.6;border-radius:12px;white-space:pre-wrap;word-break:break-word;";
    fetch(url).then(r => r.text()).then(t => { pre.textContent = t; }).catch(() => { pre.textContent = "Erro ao carregar arquivo."; });
    container.appendChild(pre);
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download = nome;
    a.textContent = "⬇️ Baixar " + nome;
    a.style.cssText = "color:#7aa8ff;font-size:1.1rem;padding:20px;display:block;text-align:center;";
    container.appendChild(a);
  }
}

function fecharViewerReact() {
  const container = document.getElementById("viewer-react-container");
  if (!container) return;
  if (viewerRoot) {
    try { viewerRoot.unmount(); } catch {}
    viewerRoot = null;
  }
  container.remove();
}

/* ---------- Cards de arquivo ---------- */
function cardArquivo(tipo, payload) {
  const card = el("div", "ia-embed ia-embed-" + tipo.toLowerCase());
  const erro = t => card.appendChild(el("div", "ia-embed-erro", t));

  if (tipo === "IMAGE") {
    const wrap = el("div", "ia-embed-img-wrap");
    const img = el("img", "ia-embed-img");
    img.alt = payload.name || "imagem";
    wrap.appendChild(img);
    const overlay = el("div", "ia-embed-img-overlay");
    const lupa = el("span");
    lupa.innerHTML = ICONS.search;
    overlay.appendChild(lupa);
    wrap.appendChild(overlay);
    wrap.onclick = async () => {
      try {
        const blob = await blobAutenticado(payload.url);
        abrirViewerReact(URL.createObjectURL(blob), payload.name || "imagem", "image");
      } catch (e) {
        erro("Não consegui abrir a imagem: " + e.message);
      }
    };
    card.appendChild(wrap);
    card.appendChild(el("div", "ia-embed-cap", payload.name || ""));
    blobAutenticado(payload.url)
      .then(b => { img.src = URL.createObjectURL(b); })
      .catch(() => erro("Não consegui carregar a imagem."));
    return card;
  }

  const ehZip = /\.zip$/i.test(String(payload.name || ""));
  const head = el("div", "ia-embed-head");
  head.appendChild(el("span", "ia-embed-icone", tipo === "HTML" ? "🌐" : tipo === "FILE" ? "📄" : "💻"));
  const info = el("div", "ia-embed-info");
  info.appendChild(el("span", "ia-embed-nome", payload.name || "arquivo"));
  info.appendChild(el("span", "ia-embed-tipo", tipo === "HTML" ? "Página HTML" : ehZip ? "Arquivo ZIP" : tipo === "FILE" ? "Arquivo salvo" : "Código salvo"));
  head.appendChild(info);
  card.appendChild(head);

  const rotulo = tipo === "HTML" ? "Ver página" : tipo === "CODE" ? "Ver código" : ehZip ? "Baixar ZIP" : "Baixar";
  const btn = el("button", "ia-embed-abrir", rotulo);
  btn.type = "button";
  btn.onclick = async () => {
    btn.disabled = true;
    btn.textContent = "Abrindo...";
    try {
      const blob = await blobAutenticado(payload.url);
      const url = URL.createObjectURL(blob);
      if (tipo === "HTML") abrirViewerReact(url, payload.name || "página.html", "html");
      else if (tipo === "CODE") abrirViewerReact(url, payload.name || "código.txt", "code");
      else {
        const a = el("a");
        a.href = url;
        a.download = payload.name || "arquivo";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (e) {
      erro("Erro ao abrir: " + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = rotulo;
    }
  };
  card.appendChild(btn);
  return card;
}

// Limpeza da resposta da IA antes de mostrar: corta a assinatura
// ("AMAO") e o emoji — o mesmo corte que o servidor faz antes de
// salvar. Só vale para mensagens da IA (as do usuário não passam aqui).
function limparTextoIA(t) {
  let s = String(t || "");
  // Normaliza para a forma composta (NFC): o modelo às vezes escreve
  // "Amão" com o til separado (a + til combinante), que o padrão abaixo
  // não enxerga — sem isso o "Amão." aparecia na tela mesmo com o corte.
  s = s.normalize("NFC");
  s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, "");
  const padrao = /[ \t]*(?:amao|amão|tá na mão|ta na mão|posso ajudar em mais alguma coisa|precisa de mais alguma coisa|se precisar é só chamar|se precisar é só falar|qualquer coisa é só chamar|qualquer coisa é só falar|estou à disposição|fico à disposição)[ \t.!?…]*(\n\n\[|\s*$)/giu;
  let antes;
  do { antes = s; s = s.replace(padrao, "$1"); } while (s !== antes);
  return s;
}
function renderConteudoIA(div, texto) {
  texto = limparTextoIA(texto);
  div.classList.add("md");
  div.replaceChildren();
  for (const parte of parseMarcadores(texto || "")) {
    if (parte.tipo === "LINKS") div.appendChild(cardLinks(parte.payload));
    else if (parte.tipo === "CLIMA") div.appendChild(cardClima(parte.payload));
    else if (parte.tipo === "PERMISSAO") div.appendChild(cardPermissao(parte.payload));
    else if (parte.tipo !== "texto") div.appendChild(cardArquivo(parte.tipo, parte.payload));
    else if (parte.conteudo.trim()) div.appendChild(renderMarkdown(parte.conteudo));
  }
}

/* ---------- Widget de permissão: Permitir / Recusar ---------- */
// O servidor anexa [PERMISSAO] quando uma ferramenta precisa de
// permissão e o modo dela é "perguntar". O widget deixa permitir
// (sempre ou só uma vez) ou recusar — e, ao permitir, manda a pergunta
// de novo para a IA fazer o que foi pedido.
function reenviarUltimaPergunta() {
  let texto = "";
  for (let i = S.messages.length - 1; i >= 0; i--) {
    if (S.messages[i].role === "user") { texto = S.messages[i].content || ""; break; }
  }
  if (!texto.trim()) return;
  // Continua de onde parou: leva o pedaço já respondido para o Worker
  // continuar dele em vez de recomeçar do zero.
  if (parcialContinuar) enviarComParcial = true;
  $("inputMsg").value = texto;
  $("inputMsg").focus();
  enviarMensagem();
}
function cardPermissao(payload) {
  const p = payload || {};
  const card = el("div", "ia-embed perm-card");
  const titulo = el("div", "perm-titulo");
  if (p.icone) {
    const img = el("img", "perm-icone");
    img.src = p.icone;
    img.alt = "";
    titulo.appendChild(img);
  }
  titulo.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>');
  titulo.appendChild(document.createTextNode(" Permissão necessária"));
  card.appendChild(titulo);
  card.appendChild(el("div", "perm-texto", "A IA quer " + (p.acao || ("usar " + (p.label || "esta permissão"))) + "."));
  const botoes = el("div", "perm-botoes");
  const estado = el("div", "perm-estado hidden");
  async function decidir(modo, textoEstado, reenviar) {
    for (const b of botoes.querySelectorAll("button")) b.disabled = true;
    try {
      const d = await apiPostComRetry("/api/ia/permissoes", { conector: p.conector, permissao: p.permissao, modo });
      if (!d || !d.ok) throw new Error((d && d.erro) || "Não consegui salvar a permissão.");
      estado.textContent = textoEstado;
      estado.classList.remove("hidden");
      botoes.classList.add("hidden");
      if (reenviar) reenviarUltimaPergunta();
    } catch (e) {
      for (const b of botoes.querySelectorAll("button")) b.disabled = false;
      estado.textContent = "Não consegui salvar: " + erroAmigavel(e);
      estado.classList.remove("hidden");
    }
  }
  const bSempre = el("button", "btn pri", "Permitir sempre");
  bSempre.onclick = () => decidir("sempre", "Permitido sempre ✓", true);
  const bVez = el("button", "btn", "Permitir uma vez");
  bVez.onclick = () => decidir("uma_vez", "Permitido uma vez ✓", true);
  const bNao = el("button", "btn", "Recusar");
  bNao.onclick = () => decidir("negar", "Recusado.", false);
  botoes.append(bSempre, bVez, bNao);
  card.append(botoes, estado);
  return card;
}

/* ---------- Widgets React: cartão de links e clima ---------- */
// O servidor anexa [LINKS] (fontes da pesquisa, com links clicáveis) ou
// [CLIMA] (clima estruturado) ao fim da resposta. Se o React não carregou
// (CDN fora, por exemplo), o mesmo cartão é montado em DOM normal.
function temReact() { return !!(window.React && window.ReactDOM && window.ReactDOM.createRoot); }
function dominio(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return String(url || ""); } }

async function buscarClima(opcoes) {
  const corpo = {};
  if (typeof opcoes.lat === "number" && typeof opcoes.lon === "number") { corpo.lat = opcoes.lat; corpo.lon = opcoes.lon; }
  if (opcoes.cidade) corpo.cidade = opcoes.cidade;
  const r = await fetch(API + "/api/ia/clima?tokenid=" + encodeURIComponent(await token()), {
    method: "POST", headers: JSON_H, body: JSON.stringify(corpo)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.erro || "Erro " + r.status);
  return d;
}

function tituloLinks(tipo) {
  return tipo === "precos" ? "Produtos e preços" : tipo === "noticias" ? "Notícias" : tipo === "resultados" ? "Resultados" : tipo === "lancamentos" ? "Lançamentos" : tipo === "cotacao" ? "Cotação" : "Fontes da pesquisa";
}

function LinksCardReact({ payload }) {
  const R = window.React;
  const itens = Array.isArray(payload.itens) ? payload.itens : [];
  return R.createElement("div", { className: "ia-embed links-card" },
    R.createElement("div", { className: "links-titulo" }, "🔗 " + tituloLinks(payload.tipo)),
    R.createElement("div", { className: "links-lista" },
      itens.map((it, i) =>
        R.createElement("a", { key: i, className: "links-item", href: it.url, target: "_blank", rel: "noopener noreferrer" },
          R.createElement("span", { className: "links-item-titulo" }, it.titulo || it.url),
          it.trecho ? R.createElement("span", { className: "links-item-trecho" }, it.trecho) : null,
          R.createElement("span", { className: "links-item-url" }, dominio(it.url) + " ↗")
        )
      )
    )
  );
}

function cardLinksFallback(payload) {
  const itens = Array.isArray(payload.itens) ? payload.itens : [];
  const card = el("div", "ia-embed links-card");
  card.appendChild(el("div", "links-titulo", "🔗 " + tituloLinks(payload.tipo)));
  const lista = el("div", "links-lista");
  for (const it of itens) {
    const a = el("a", "links-item");
    a.href = it.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.appendChild(el("span", "links-item-titulo", it.titulo || it.url));
    if (it.trecho) a.appendChild(el("span", "links-item-trecho", it.trecho));
    a.appendChild(el("span", "links-item-url", dominio(it.url) + " ↗"));
    lista.appendChild(a);
  }
  card.appendChild(lista);
  return card;
}

function cardLinks(payload) {
  const itens = Array.isArray(payload?.itens) ? payload.itens : [];
  if (!itens.length) return el("div");
  if (temReact()) {
    const card = el("div");
    try {
      const root = window.ReactDOM.createRoot(card);
      const elReact = window.React.createElement(LinksCardReact, { payload });
      // React 18 renderiza de forma assíncrona: sem isso o cartão ainda
      // estaria vazio quando o scroll mede a altura, e a tela parava em
      // cima do widget da pesquisa. flushSync força o render na hora, com
      // a altura final.
      if (window.ReactDOM.flushSync) window.ReactDOM.flushSync(() => root.render(elReact));
      else root.render(elReact);
      return card;
    } catch (e) { console.warn("[Kloewa] Links React:", e); }
  }
  return cardLinksFallback(payload);
}

function ClimaWidgetReact({ payload }) {
  const R = window.React;
  const [dados, setDados] = R.useState(payload || {});
  const [estado, setEstado] = R.useState("pronto");
  const [erro, setErro] = R.useState("");
  const clima = dados.clima || dados;
  const cidade = dados.cidade || clima.cidade || "";
  const estadoUf = dados.estado || clima.estado || "";
  const bairro = dados.bairro || clima.bairro || "";
  const lugar = [bairro, cidade, estadoUf].filter(Boolean).join(" · ") || "Seu clima";
  async function atualizar(opcoes) {
    setEstado("carregando"); setErro("");
    try {
      const d = await buscarClima(opcoes);
      const novo = d.clima || {};
      setDados({ ...d, ...novo, cidade: d.cidade || novo.cidade, estado: d.estado || novo.estado, bairro: d.bairro || novo.bairro });
      setEstado("pronto");
    } catch (e) { setErro(e.message || "Não consegui buscar o clima."); setEstado("erro"); }
  }
  function exata() {
    if (!navigator.geolocation) { setErro("Este aparelho não informa a localização exata. Use a aproximada."); setEstado("erro"); return; }
    setEstado("pedindo");
    navigator.geolocation.getCurrentPosition(
      (pos) => atualizar({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => { setErro("Permissão negada. Tente a aproximada."); setEstado("erro"); },
      { timeout: 10000 }
    );
  }
  const carregando = estado === "carregando" || estado === "pedindo";
  const resultados = Array.isArray(dados.resultados) ? dados.resultados : [];
  return R.createElement("div", { className: "ia-embed clima-widget" },
    R.createElement("div", { className: "clima-cidade" }, "🌤️ " + lugar),
    clima.temperatura ? R.createElement("div", { className: "clima-temp" }, clima.temperatura) : null,
    clima.condicao ? R.createElement("div", { className: "clima-cond" }, clima.condicao) : null,
    R.createElement("div", { className: "clima-detalhes" },
      clima.minima || clima.maxima ? R.createElement("span", null, "Mín " + (clima.minima || "—") + " · Máx " + (clima.maxima || "—")) : null,
      clima.umidade ? R.createElement("span", null, "Umidade " + clima.umidade) : null,
      clima.vento ? R.createElement("span", null, "Vento " + clima.vento) : null
    ),
    (!clima.temperatura && resultados.length) ? R.createElement("div", { className: "links-lista" },
      resultados.slice(0, 3).map((it, i) =>
        R.createElement("a", { key: i, className: "links-item", href: it.url, target: "_blank", rel: "noopener noreferrer" },
          R.createElement("span", { className: "links-item-titulo" }, it.titulo || it.url),
          it.trecho ? R.createElement("span", { className: "links-item-trecho" }, it.trecho) : null
        )
      )
    ) : null,
    R.createElement("div", { className: "clima-loc" },
      R.createElement("p", null, "Quer o clima aí onde você está? A localização exata é a recomendada — acha até o bairro. A aproximada também funciona e pega a cidade certinho."),
      R.createElement("div", { className: "clima-botoes" },
        R.createElement("button", { type: "button", className: "btn pri", disabled: carregando, onClick: exata }, carregando && estado === "pedindo" ? "Pedindo localização…" : "📍 Exata (recomendado)"),
        R.createElement("button", { type: "button", className: "btn", disabled: carregando, onClick: () => atualizar({}) }, carregando && estado === "carregando" ? "Buscando…" : "🏙️ Aproximada (só a cidade)")
      ),
      erro ? R.createElement("div", { className: "clima-erro" }, erro) : null
    )
  );
}

function cardClimaFallback(payload) {
  const card = el("div", "ia-embed clima-widget");
  const dados = payload || {};
  const clima = dados.clima || dados;
  const lugar = [dados.bairro || clima.bairro, dados.cidade || clima.cidade, dados.estado || clima.estado].filter(Boolean).join(" · ") || "Seu clima";
  const corpo = el("div");
  function desenhar(d, errTxt) {
    corpo.replaceChildren();
    const c = (d && d.clima) || d || {};
    corpo.appendChild(el("div", "clima-cidade", "🌤️ " + ([d.bairro || c.bairro, d.cidade || c.cidade, d.estado || c.estado].filter(Boolean).join(" · ") || "Seu clima")));
    if (c.temperatura) corpo.appendChild(el("div", "clima-temp", c.temperatura));
    if (c.condicao) corpo.appendChild(el("div", "clima-cond", c.condicao));
    const det = el("div", "clima-detalhes");
    if (c.minima || c.maxima) det.appendChild(el("span", null, "Mín " + (c.minima || "—") + " · Máx " + (c.maxima || "—")));
    if (c.umidade) det.appendChild(el("span", null, "Umidade " + c.umidade));
    if (c.vento) det.appendChild(el("span", null, "Vento " + c.vento));
    corpo.appendChild(det);
    if (!c.temperatura && Array.isArray(d.resultados) && d.resultados.length) {
      const lista = el("div", "links-lista");
      for (const it of d.resultados.slice(0, 3)) {
        const a = el("a", "links-item");
        a.href = it.url; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.appendChild(el("span", "links-item-titulo", it.titulo || it.url));
        if (it.trecho) a.appendChild(el("span", "links-item-trecho", it.trecho));
        lista.appendChild(a);
      }
      corpo.appendChild(lista);
    }
    if (errTxt) corpo.appendChild(el("div", "clima-erro", errTxt));
  }
  desenhar(dados);
  card.appendChild(corpo);
  const loc = el("div", "clima-loc");
  loc.appendChild(el("p", null, "Quer o clima aí onde você está? A localização exata é a recomendada — acha até o bairro. A aproximada também funciona e pega a cidade certinho."));
  const botoes = el("div", "clima-botoes");
  const bExata = el("button", "btn pri", "📍 Exata (recomendado)");
  const bAprox = el("button", "btn", "🏙️ Aproximada (só a cidade)");
  bExata.type = "button"; bAprox.type = "button";
  async function atualizar(opcoes) {
    bExata.disabled = true; bAprox.disabled = true;
    try {
      const d = await buscarClima(opcoes);
      const novo = d.clima || {};
      desenhar({ ...d, ...novo, cidade: d.cidade || novo.cidade, estado: d.estado || novo.estado, bairro: d.bairro || novo.bairro });
    } catch (e) { desenhar(dados, e.message || "Não consegui buscar o clima."); }
    bExata.disabled = false; bAprox.disabled = false;
  }
  bExata.onclick = () => {
    if (!navigator.geolocation) { desenhar(dados, "Este aparelho não informa a localização exata. Use a aproximada."); return; }
    bExata.textContent = "Pedindo localização…";
    navigator.geolocation.getCurrentPosition(
      (pos) => { bExata.textContent = "📍 Exata (recomendado)"; atualizar({ lat: pos.coords.latitude, lon: pos.coords.longitude }); },
      () => { bExata.textContent = "📍 Exata (recomendado)"; desenhar(dados, "Permissão negada. Tente a aproximada."); },
      { timeout: 10000 }
    );
  };
  bAprox.onclick = () => atualizar({});
  botoes.appendChild(bExata); botoes.appendChild(bAprox);
  loc.appendChild(botoes);
  card.appendChild(loc);
  return card;
}

function cardClima(payload) {
  if (!payload || typeof payload !== "object") return el("div");
  if (temReact()) {
    const card = el("div");
    try {
      const root = window.ReactDOM.createRoot(card);
      const elReact = window.React.createElement(ClimaWidgetReact, { payload });
      // Mesmo motivo do cardLinks: render síncrono para a altura estar
      // final quando o scroll é medido.
      if (window.ReactDOM.flushSync) window.ReactDOM.flushSync(() => root.render(elReact));
      else root.render(elReact);
      return card;
    } catch (e) { console.warn("[Kloewa] Clima React:", e); }
  }
  return cardClimaFallback(payload);
}

/* ---------- Quadro "Gerando sua arte" ---------- */
let quadroArte = null, animArte = 0;

function esconderArte() {
  cancelAnimationFrame(animArte);
  quadroArte?.remove();
  quadroArte = null;
  $("messages").classList.remove("gerando");
}

function criarArte() {
  quadroArte = el("div", "arte-box");
  quadroArte.innerHTML = '<canvas width="640" height="640"></canvas><div class="arte-info"><b></b><span></span></div>';
  $("messages").classList.add("gerando");
  const estavaNoFim = pertoDoFim($("messages"));
  $("messages").appendChild(quadroArte);
  if (estavaNoFim) $("messages").scrollTop = $("messages").scrollHeight;
  const ctx = quadroArte.querySelector("canvas").getContext("2d");
  const pontos = Array.from({ length: 110 }, () => ({
    x: Math.random() * 640, y: Math.random() * 640,
    vx: (Math.random() - .5) * 5, vy: (Math.random() - .5) * 5,
    r: 2 + Math.random() * 4
  }));
  (function desenhar() {
    ctx.clearRect(0, 0, 640, 640);
    ctx.fillStyle = "#6c9dff";
    for (const p of pontos) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > 640) p.vx *= -1;
      if (p.y < 0 || p.y > 640) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    animArte = requestAnimationFrame(desenhar);
  })();
}

function atualizarArte(obj) {
  if (obj.status === "erro") return esconderArte();
  if (!quadroArte?.isConnected) { esconderArte(); criarArte(); }
  quadroArte.querySelector("b").textContent = obj.porcentagem + "%";
  quadroArte.querySelector("span").textContent = obj.imagemId ? "Arte pronta!" : "Gerando sua arte...";
}

/* ---------- Rolagem ---------- */
// Perto do fim = faltam menos de 120px para o fim da conversa. Cada ponto
// que acrescenta conteúdo guarda se o usuário estava no fim ANTES de
// anexar e só desce se estava — quem rolou para cima lendo mensagens
// antigas não é puxado para o fim.
function pertoDoFim(box) { return box.scrollHeight - box.scrollTop - box.clientHeight < 120; }

/* ---------- Mensagens ---------- */
// Opções clicáveis de uma mensagem (campo `opcoes`: [{ id, rotulo,
// valor }]): botões com a letra da opção (A, B, C...), sem emoji, no
// visual do app (funciona no tema claro e no escuro). Tocar numa opção
// coloca o `valor` dela no campo de mensagem e dá foco no campo; o
// usuário envia sozinho — nada é enviado automaticamente.
const LETRAS_OPCAO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function criarOpcoesMsg(opcoes) {
  const wrap = el("div", "msg-opcoes");
  wrap.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 10px;align-self:flex-start;";
  opcoes.forEach((op, idx) => {
    const letra = LETRAS_OPCAO[idx] || String(idx + 1);
    const b = el("button", "msg-opcao", letra + ". " + (op.rotulo || op.valor || ""));
    b.type = "button";
    b.style.cssText = "padding:8px 14px;border-radius:999px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:.9rem;cursor:pointer;";
    b.onclick = () => {
      const campo = $("inputMsg");
      if (!campo) return;
      campo.value = op.valor != null ? String(op.valor) : (op.rotulo || "");
      campo.dispatchEvent(new Event("input")); // ajusta a altura do campo
      campo.focus();
    };
    wrap.appendChild(b);
  });
  return wrap;
}
// Detalhes do erro: bloco expansível embaixo da mensagem de erro com o
// código e o detalhe técnico, e um botão para copiar tudo e mandar
// para quem for corrigir.
function criarDetalhesErro(d) {
  const wrap = el("div", "msg-erro-detalhes");
  wrap.style.cssText = "align-self:flex-start;max-width:92%;margin:2px 0 10px;";
  const texto = "Código: " + (d.codigo || "—") + "\nDetalhe: " + (d.detalhe || "—") + "\nHora: " + (d.hora || "—");
  const btn = el("button", "btn", "Detalhes do erro");
  btn.type = "button";
  btn.style.cssText = "padding:6px 12px;font-size:.85rem;";
  const corpo = el("div");
  corpo.style.cssText = "display:none;margin-top:8px;padding:10px;border:1px solid var(--border);border-radius:10px;background:var(--surface);";
  const pre = el("pre");
  pre.style.cssText = "margin:0;white-space:pre-wrap;word-break:break-word;font-size:.85rem;color:var(--text);";
  pre.textContent = texto;
  corpo.appendChild(pre);
  const copiar = el("button", "btn", "Copiar detalhes");
  copiar.type = "button";
  copiar.style.cssText = "margin-top:8px;padding:6px 12px;font-size:.85rem;";
  copiar.onclick = async () => {
    await copiarTexto(texto);
    copiar.textContent = "Copiado ✓";
    setTimeout(() => { copiar.textContent = "Copiar detalhes"; }, 1500);
  };
  corpo.appendChild(copiar);
  btn.onclick = () => {
    const aberto = corpo.style.display !== "none";
    corpo.style.display = aberto ? "none" : "block";
    btn.textContent = aberto ? "Detalhes do erro" : "Esconder detalhes";
  };
  wrap.appendChild(btn);
  wrap.appendChild(corpo);
  return wrap;
}
function renderMensagens() {
  const box = $("messages");
  // Guarda se o usuário estava no fim ANTES de reconstruir a tela: é
  // isso que decide se um re-render acompanha o fim ou deixa ele onde está.
  const estavaNoFim = pertoDoFim(box);
  box.replaceChildren();
  if (!S.messages.length) {
    // A URL já tem o ID de um chat: mostra que o chat está carregando,
    // em vez da tela de conversa nova (que faz parecer outro chat).
    if (S.carregandoChat) {
      const e = el("div", "ia-empty");
      e.innerHTML = `<div class="ia-msg assistant ia-digitando"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div><h2>Carregando o chat…</h2><p>Buscando as mensagens desta conversa.</p>`;
      // Sair daqui sem esperar: volta para a lista de conversas.
      const voltar = el("button", "btn", "Voltar para a lista");
      voltar.type = "button";
      voltar.onclick = voltarParaLista;
      e.appendChild(voltar);
      box.appendChild(e);
      return;
    }
    const e = el("div", "ia-empty");
    e.innerHTML = `<div class="hero-dot"></div><h2>Como posso ajudar?</h2><p>Pergunte algo ou anexe um arquivo com o clipe.</p><div class="chips"></div>`;
    preencherChips(e.querySelector(".chips"));
    box.appendChild(e);
    return;
  }
  for (let i = 0; i < S.messages.length; i++) {
    const m = S.messages[i];
    if (i === editandoIdx && m.role === "user") {
      // Editando esta mensagem: o balão vira uma caixa de edição.
      const ed = el("div", "ia-msg user ia-editando");
      ed.dataset.idx = String(i);
      const ta = el("textarea", "ia-editar-texto");
      ta.value = editarRascunho !== null ? editarRascunho : (m.content || "");
      ta.rows = 3;
      ta.oninput = () => { editarRascunho = ta.value; };
      const botoes = el("div", "ia-editar-botoes");
      const salvar = el("button", "btn pri", "Salvar");
      salvar.type = "button";
      salvar.onclick = () => salvarEdicaoMensagem();
      const cancelar = el("button", "btn", "Cancelar");
      cancelar.type = "button";
      cancelar.onclick = () => { editandoIdx = -1; editarRascunho = null; renderMensagens(); };
      botoes.append(salvar, cancelar);
      ed.append(ta, botoes);
      box.appendChild(ed);
      setTimeout(() => { try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch {} }, 0);
      continue;
    }
    const div = el("div", "ia-msg " + (m.role === "user" ? "user" : "assistant"));
    if (m.role === "user") div.textContent = (m.anexo?.fileName ? "📎 " + m.anexo.fileName + "\n" : "") + (m.content || "");
    else renderConteudoIA(div, m.content || "");
    if (i === S.msgSel) div.classList.add("selecionada");
    div.dataset.idx = String(i);
    div.addEventListener("pointerdown", (e) => iniciarPressMsg(e, i));
    div.addEventListener("pointerup", cancelarPressMsg);
    div.addEventListener("pointercancel", cancelarPressMsg);
    div.addEventListener("pointerleave", cancelarPressMsg);
    div.addEventListener("pointermove", cancelarPressMsg);
    div.addEventListener("contextmenu", (e) => { if (pressMsgTimer) e.preventDefault(); });
    box.appendChild(div);
    // Botão de copiar visível em cada mensagem (como nas IAs de verdade).
    // É irmão do balão, não filho: o long-press e a seleção ficam só no
    // balão e o botão não dispara nenhum dos dois.
    const acoes = el("div", "msg-acoes " + (m.role === "user" ? "user" : "assistant"));
    const copiar = el("button", "msg-acao");
    copiar.type = "button";
    copiar.innerHTML = '<svg class="ico" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    const rotulo = el("span", null, "Copiar");
    copiar.append(rotulo);
    copiar.onclick = async () => {
      await copiarTexto(m.content || "");
      rotulo.textContent = "Copiado ✓";
      setTimeout(() => { rotulo.textContent = "Copiar"; }, 1500);
    };
    acoes.appendChild(copiar);
    box.appendChild(acoes);
    // Opções clicáveis (A, B, C...): a mensagem pode trazer opções; tocar
    // numa coloca o texto dela no campo para o usuário enviar quando
    // quiser — nunca envia sozinho.
    if (Array.isArray(m.opcoes) && m.opcoes.length) box.appendChild(criarOpcoesMsg(m.opcoes));
    // Detalhes do erro: bloco expansível com o código e o detalhe
    // técnico, para copiar e mandar para quem for corrigir.
    if (m.erroDetalhe) box.appendChild(criarDetalhesErro(m.erroDetalhe));
    // Resposta rodando em segundo plano: avisa embaixo da última mensagem
    // do usuário enquanto a resposta não chega.
    if (S.sending && S.respostaEmSegundoPlano && m.role === "user" && i === S.messages.length - 1) {
      const aviso = el("div", "msg-segundo-plano", "Essa mensagem está rodando em segundo plano. Espere a resposta terminar e você verá ela.");
      aviso.style.cssText = "align-self:flex-end;max-width:92%;font-size:.85rem;color:var(--text-2);padding:2px 4px 8px;text-align:right;";
      box.appendChild(aviso);
    }
    // Resposta sendo gerada para esta mensagem: o balão ao vivo volta
    // para cá depois de um re-render (o replaceChildren tira ele do ar).
    const viva = bolhasAoVivo.get(m);
    if (viva) box.appendChild(viva);
  }
  // Abrir/trocar de chat e enviar vão para o fim (última mensagem); um
  // re-render qualquer só acompanha o fim se o usuário já estava nele.
  if (S.forcarFim) { box.scrollTop = box.scrollHeight; S.forcarFim = false; }
  else if (estavaNoFim) { box.scrollTop = box.scrollHeight; }
}

/* ---------- Sugestões ---------- */
function preencherChips(container) {
  container.replaceChildren();
  const lista = S.sugestoes.length ? S.sugestoes : (S.sugCarregadas ? SUGESTOES : []);
  for (const t of lista) {
    const b = el("button", "chip", t);
    b.onclick = () => { $("inputMsg").value = t; $("inputMsg").focus(); };
    container.appendChild(b);
  }
}
async function carregarSugestoes() {
  try {
    const d = await apiGet("/api/ia/suggestions");
    S.sugestoes = Array.isArray(d.suggestions) ? d.suggestions.filter(x => typeof x === "string").slice(0, 4) : [];
  } catch {}
  cacheAtualizar({ sugestoes: S.sugestoes });
  S.sugCarregadas = true;
  const c = document.querySelector("#messages .chips");
  if (c && !S.messages.length) preencherChips(c);
}

function addMensagem(role, content, extra) { S.messages.push({ role, content, ts: Date.now(), ...extra }); renderMensagens(); }

let digitandoEl = null;
function mostrarDigitando() {
  if (digitandoEl && digitandoEl.isConnected) return;
  const box = $("messages");
  digitandoEl = el("div", "ia-msg assistant ia-digitando");
  for (let i = 0; i < 3; i++) digitandoEl.appendChild(el("span", "dot"));
  const estavaNoFim = pertoDoFim(box);
  box.appendChild(digitandoEl);
  if (estavaNoFim) box.scrollTop = box.scrollHeight;
}
function removerDigitando() { if (digitandoEl) { digitandoEl.remove(); digitandoEl = null; } }

function addAviso(text) {
  const box = $("messages");
  const estavaNoFim = pertoDoFim(box);
  box.appendChild(el("div", "ia-msg aviso", "⚠️ " + text));
  if (estavaNoFim) box.scrollTop = box.scrollHeight;
}

/* ---------- Seleção de mensagem (funçõezinhas) ---------- */
let pressMsgTimer = null;
let barraMsgEl = null;
// Edição de mensagem: qual índice está sendo editado e o rascunho digitado
// (o rascunho sobrevive a um render no meio da edição).
let editandoIdx = -1;
let editarRascunho = null;
// Corte pendente para o próximo envio: { id, indice } da mensagem editada
// (ou da pergunta anterior, no "Gerar de novo"). O Worker corta o
// histórico guardado no mesmo ponto antes de responder.
let editarPendente = null;
function iniciarPressMsg(e, i) {
  if (e.button !== undefined && e.button !== 0) return;
  cancelarPressMsg();
  pressMsgTimer = setTimeout(() => {
    pressMsgTimer = null;
    selecionarMensagem(i);
    if (navigator.vibrate) navigator.vibrate(20);
  }, 450);
}
function cancelarPressMsg() {
  if (pressMsgTimer) { clearTimeout(pressMsgTimer); pressMsgTimer = null; }
}
function selecionarMensagem(i) {
  if (i < 0 || i >= S.messages.length) return;
  limparSelecaoTexto();
  S.msgSel = i;
  document.querySelectorAll("#messages .ia-msg").forEach((d) => {
    d.classList.toggle("selecionada", Number(d.dataset.idx) === i);
  });
  renderBarraMsg();
}
function fecharSelecaoMsg() {
  S.msgSel = -1;
  limparSelecaoTexto();
  document.querySelectorAll("#messages .ia-msg.selecionada").forEach((d) => d.classList.remove("selecionada"));
  renderBarraMsg();
}
// Tira a classe que deixa o texto selecionável e limpa qualquer seleção
// nativa que esteja ativa (ao fechar o painel ou trocar de mensagem).
function limparSelecaoTexto() {
  document.querySelectorAll("#messages .ia-msg.texto-selecionavel").forEach((d) => d.classList.remove("texto-selecionavel"));
  try { const s = window.getSelection && window.getSelection(); if (s) s.removeAllRanges(); } catch {}
}
// "Selecionar texto": só quando a pessoa toca nesse botão o texto da
// mensagem fica selecionável (e já vem selecionado, com as alças do
// sistema, para copiar ou ajustar). Segurar a mensagem não seleciona.
function selecionarTextoMensagem() {
  const sel = S.msgSel >= 0 ? S.messages[S.msgSel] : null;
  if (!sel) return;
  const div = document.querySelector('#messages .ia-msg[data-idx="' + S.msgSel + '"]');
  if (!div) return;
  limparSelecaoTexto();
  div.classList.add("texto-selecionavel");
  try {
    const s = window.getSelection();
    s.removeAllRanges();
    const r = document.createRange();
    r.selectNodeContents(div);
    s.addRange(r);
  } catch {}
}
function montarBarraMsg() {
  if (barraMsgEl) return;
  barraMsgEl = el("div", "msg-bar");
  barraMsgEl.style.display = "none";
  const copiar = el("button", "msg-bar-btn");
  copiar.type = "button";
  copiar.textContent = "⧉ Copiar";
  copiar.onclick = copiarMensagem;
  const selecionar = el("button", "msg-bar-btn");
  selecionar.type = "button";
  selecionar.id = "btnMsgSelecionarTexto";
  selecionar.textContent = "Selecionar texto";
  selecionar.onclick = selecionarTextoMensagem;
  const editar = el("button", "msg-bar-btn");
  editar.type = "button";
  editar.id = "btnMsgEditar";
  editar.textContent = "✎ Editar";
  editar.onclick = iniciarEdicaoMensagem;
  const reenviar = el("button", "msg-bar-btn");
  reenviar.type = "button";
  reenviar.id = "btnMsgReenviar";
  reenviar.onclick = reenviarMensagem;
  const fechar = el("button", "msg-bar-btn");
  fechar.type = "button";
  fechar.textContent = "✕";
  fechar.onclick = fecharSelecaoMsg;
  barraMsgEl.append(copiar, selecionar, editar, reenviar, fechar);
  document.querySelector(".composer-wrap").insertBefore(barraMsgEl, document.querySelector(".ia-compose"));
}
function renderBarraMsg() {
  montarBarraMsg();
  const sel = S.msgSel >= 0 ? S.messages[S.msgSel] : null;
  if (!sel) { barraMsgEl.style.display = "none"; return; }
  const btnReenviar = barraMsgEl.querySelector("#btnMsgReenviar");
  if (btnReenviar) {
    btnReenviar.textContent = sel.role === "user" ? "↺ Enviar de novo" : "↺ Gerar de novo";
    // Enquanto uma resposta gera, Editar e Enviar/Gerar de novo ficam
    // desativados: tocar neles de novo faria outra requisição do mesmo
    // texto. Copiar e Selecionar texto continuam liberados.
    btnReenviar.disabled = !!S.sending;
  }
  const btnEditar = barraMsgEl.querySelector("#btnMsgEditar");
  if (btnEditar) {
    btnEditar.style.display = sel.role === "user" ? "" : "none";
    btnEditar.disabled = !!S.sending;
  }
  barraMsgEl.style.display = "flex";
}
// Copia um texto (clipboard, com fallback de textarea). Usado pelo botão
// de copiar de cada mensagem e pelo Copiar do long-press.
async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto || "");
  } catch {
    const ta = document.createElement("textarea");
    ta.value = texto || "";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch {}
    ta.remove();
  }
}
async function copiarMensagem() {
  const sel = S.msgSel >= 0 ? S.messages[S.msgSel] : null;
  if (!sel) return;
  await copiarTexto(sel.content || "");
  $("stepsTxt").textContent = "Copiado.";
  setTimeout(() => { if ($("stepsTxt").textContent === "Copiado.") $("stepsTxt").textContent = ""; }, 1500);
}
// Corta a conversa no índice (a mensagem e tudo depois somem) e reenvia
// o texto como mensagem nova, dizendo ao Worker qual era a mensagem
// (id ou índice) para ele cortar o histórico guardado no mesmo ponto.
// Trava: enquanto uma resposta gera, não corta nem reenvia de novo —
// tocar em Editar/Enviar de novo duas vezes faria duas requisições.
function cortarEEnviar(indice, texto, id) {
  if (indice < 0 || indice >= S.messages.length) return;
  if (!texto || !texto.trim()) return;
  if (S.sending) {
    const st = $("stepsTxt");
    if (st) {
      st.textContent = "Aguarde a resposta terminar.";
      setTimeout(() => { if (st.textContent === "Aguarde a resposta terminar.") st.textContent = ""; }, 2000);
    }
    return;
  }
  fecharSelecaoMsg();
  S.messages = S.messages.slice(0, indice);
  renderMensagens();
  editarPendente = { id: id || null, indice };
  $("inputMsg").value = texto;
  $("inputMsg").focus();
  enviarMensagem();
}
function iniciarEdicaoMensagem() {
  const sel = S.msgSel >= 0 ? S.messages[S.msgSel] : null;
  if (!sel || sel.role !== "user") return;
  editandoIdx = S.msgSel;
  editarRascunho = null;
  fecharSelecaoMsg();
  renderMensagens();
}
function salvarEdicaoMensagem() {
  if (editandoIdx < 0 || editandoIdx >= S.messages.length) { editandoIdx = -1; editarRascunho = null; return; }
  const ed = document.querySelector("#messages .ia-editando .ia-editar-texto");
  const texto = (ed ? ed.value : S.messages[editandoIdx].content || "").trim();
  if (!texto) { editandoIdx = -1; editarRascunho = null; renderMensagens(); return; }
  const alvo = S.messages[editandoIdx];
  const id = alvo && alvo.id ? String(alvo.id) : null;
  const indice = editandoIdx;
  editandoIdx = -1;
  editarRascunho = null;
  cortarEEnviar(indice, texto, id);
}
function reenviarMensagem() {
  const sel = S.msgSel >= 0 ? S.messages[S.msgSel] : null;
  if (!sel) return;
  if (sel.role === "user") {
    // Enviar de novo: corta na mensagem e reenvia o mesmo texto, sem duplicar.
    cortarEEnviar(S.msgSel, sel.content || "", sel.id ? String(sel.id) : null);
  } else {
    // Gerar de novo: corta na pergunta anterior e reenvia ela; a resposta
    // antiga some e uma nova aparece no lugar.
    let idx = -1;
    for (let i = S.msgSel - 1; i >= 0; i--) {
      if (S.messages[i].role === "user") { idx = i; break; }
    }
    if (idx < 0) { $("stepsTxt").textContent = "Não há mensagem anterior para gerar de novo."; return; }
    const pergunta = S.messages[idx];
    cortarEEnviar(idx, pergunta.content || "", pergunta.id ? String(pergunta.id) : null);
  }
}

/* ---------- Chats ---------- */
function renderLista() {
  const side = $("sideChats");
  side.replaceChildren();
  atualizarChatPrincipal();
  // Carregando o histórico pela primeira vez (sem nada em cache).
  if (S.carregandoLista && !S.chats.length) {
    for (let i = 0; i < 5; i++) side.appendChild(el("div", "chat-skeleton"));
    return;
  }
  // A lista não carregou e não há nada para mostrar: erro com retry.
  if (S.erroLista && !S.chats.length) {
    const box = el("div", "chat-lista-erro");
    box.appendChild(el("div", "chat-lista-erro-txt", "Não consegui carregar as conversas."));
    const btn = el("button", "btn", "Tentar de novo");
    btn.type = "button";
    btn.onclick = () => { S.erroLista = null; carregarChats(); };
    box.appendChild(btn);
    side.appendChild(box);
    return;
  }
  if (!S.chats.length) {
    const vazio = el("div", "chat-vazio");
    vazio.appendChild(el("div", "chat-vazio-ico", "💬"));
    vazio.appendChild(el("div", "chat-vazio-txt", "Nenhuma conversa ainda"));
    vazio.appendChild(el("div", "chat-vazio-sub", "Toque em “Nova conversa” para começar."));
    side.appendChild(vazio);
    return;
  }
  // O chat principal não entra na lista: ele tem o próprio cartão em
  // destaque acima dela.
  const outrosChats = S.chats.filter(c => c.id !== CHAT_PRINCIPAL_ID);
  if (!outrosChats.length) {
    const vazio = el("div", "chat-vazio");
    vazio.appendChild(el("div", "chat-vazio-ico", "💬"));
    vazio.appendChild(el("div", "chat-vazio-txt", "Nenhuma outra conversa"));
    vazio.appendChild(el("div", "chat-vazio-sub", "Toque em “Nova conversa” para começar."));
    side.appendChild(vazio);
    return;
  }
  const ordenados = [...outrosChats].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return (b.updatedAt || 0) - (a.updatedAt || 0);
  });
  const fixadas = ordenados.filter(c => c.pinned);
  const outras = ordenados.filter(c => !c.pinned);
  if (fixadas.length) {
    side.appendChild(el("div", "drawer-secao", "Fixadas"));
    for (const c of fixadas) side.appendChild(criarItemChat(c));
  }
  if (outras.length) {
    if (fixadas.length) side.appendChild(el("div", "drawer-secao", "Conversas"));
    for (const c of outras) side.appendChild(criarItemChat(c));
  }
}

function criarItemChat(c) {
  // O item está sendo renomeado: vira o editor no lugar do botão.
  if (S.renomeandoId === c.id) return criarItemRenomear(c);
  const ocupado = S.ops.apagando.has(c.id) || S.ops.fixando.has(c.id) || S.ops.renomeando.has(c.id);
  const b = el("button", "chat-item"
    + (c.id === S.chatId ? " active" : "")
    + (S.selectMode && S.selected.has(c.id) ? " selected" : "")
    + (ocupado ? " busy" : ""));
  b.type = "button";
  // Item com operação em andamento não aceita clique (sem duplo envio).
  b.disabled = ocupado;
  if (S.selectMode) {
    const chk = el("span", "chat-check");
    chk.innerHTML = S.selected.has(c.id) ? ICONS.checkOn : ICONS.checkOff;
    b.appendChild(chk);
  }
  if (c.pinned) {
    const pin = el("span", "chat-pin-icon");
    pin.title = "Fixada";
    pin.innerHTML = ICONS.pin;
    b.appendChild(pin);
  }
  b.appendChild(el("span", "chat-item-label", c.title || "Conversa"));
  if (ocupado) b.appendChild(el("span", "chat-item-spin"));

  let pressTimer = null;
  let longPressAtivado = false;
  const iniciarPress = () => {
    longPressAtivado = false;
    pressTimer = setTimeout(() => {
      longPressAtivado = true;
      entrarSelecao(c.id);
      if (navigator.vibrate) navigator.vibrate(30);
    }, 450);
  };
  const cancelarPress = () => {
    if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
  };
  b.addEventListener("mousedown", iniciarPress);
  b.addEventListener("mouseup", cancelarPress);
  b.addEventListener("mouseleave", cancelarPress);
  b.addEventListener("touchstart", iniciarPress, { passive: true });
  b.addEventListener("touchend", cancelarPress);
  b.addEventListener("touchcancel", cancelarPress);
  b.addEventListener("touchmove", cancelarPress);
  b.addEventListener("contextmenu", e => { if (pressTimer) e.preventDefault(); });
  b.onclick = e => {
    if (longPressAtivado) {
      longPressAtivado = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (S.selectMode) toggleSelecionado(c.id);
    else {
      // Chat do histórico principal: não é de pasta nenhuma, então
      // limpa o projeto (senão o projeto do chat anterior vazaria
      // para este). O abrirChat confirma pelo servidor ao carregar.
      if (S.projetoId) { S.projetoId = null; S.projetoNome = ""; renderProjetoChip(); }
      abrirChat(c.id);
    }
  };
  return b;
}

/* Editor de renomear dentro da própria lista: o campo fica aberto
   enquanto a solicitação roda e só fecha depois da confirmação. */
function criarItemRenomear(c) {
  const ocupado = S.ops.renomeando.has(c.id);
  const box = el("div", "chat-item chat-item-renomear");
  const input = el("input", "chat-item-rename-input");
  input.type = "text";
  input.value = S.renameValor != null ? S.renameValor : (c.title || "");
  input.maxLength = 60;
  input.disabled = ocupado;
  input.setAttribute("aria-label", "Novo nome da conversa");
  input.addEventListener("input", () => { S.renameValor = input.value; });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); confirmarRenomear(c.id); }
    else if (e.key === "Escape") { e.stopPropagation(); cancelarRenomear(); }
  });
  const btnOk = el("button", "chat-rename-ok");
  btnOk.type = "button";
  btnOk.title = "Confirmar";
  btnOk.disabled = ocupado;
  if (ocupado) btnOk.appendChild(el("span", "spin"));
  else btnOk.textContent = "✓";
  btnOk.onclick = () => confirmarRenomear(c.id);
  const btnX = el("button", "chat-rename-cancel");
  btnX.type = "button";
  btnX.title = "Cancelar";
  btnX.textContent = "✕";
  btnX.disabled = ocupado;
  btnX.onclick = cancelarRenomear;
  box.append(input, btnOk, btnX);
  if (S.erroRename) box.appendChild(el("div", "chat-rename-erro", S.erroRename));
  return box;
}

/* ---------- Seleção múltipla ---------- */
function entrarSelecao(id) {
  S.selectMode = true;
  S.selected.add(id);
  renderLista();
  renderBarraSelecao();
}
function sairSelecao() {
  S.selectMode = false;
  S.selected.clear();
  cancelarRenomear();
  renderLista();
  renderBarraSelecao();
}
function toggleSelecionado(id) {
  if (S.selected.has(id)) S.selected.delete(id);
  else S.selected.add(id);
  if (S.selected.size === 0) S.selectMode = false;
  renderLista();
  renderBarraSelecao();
}

let barraSelecaoEl = null;
function montarBarraSelecao() {
  if (barraSelecaoEl) return;
  barraSelecaoEl = el("div", "selecao-bar");
  const topo = el("div", "selecao-topo");
  const txt = el("span", "selecao-txt", "");
  const fechar = el("button", "selecao-fechar");
  fechar.type = "button";
  fechar.title = "Cancelar seleção";
  fechar.textContent = "✕";
  fechar.onclick = sairSelecao;
  topo.append(txt, fechar);
  const acoes = el("div", "selecao-acoes");
  const btnFixar = el("button", "selecao-btn");
  btnFixar.type = "button";
  btnFixar.onclick = alternarFixarSelecionados;
  const btnRenomear = el("button", "selecao-btn");
  btnRenomear.type = "button";
  btnRenomear.onclick = () => {
    const ids = [...S.selected];
    if (ids.length === 1) iniciarRenomear(ids[0]);
  };
  const btnApagar = el("button", "selecao-btn selecao-btn-perigo");
  btnApagar.type = "button";
  btnApagar.onclick = apagarSelecionados;
  acoes.append(btnFixar, btnRenomear, btnApagar);
  barraSelecaoEl.append(topo, acoes);
  barraSelecaoEl._txt = txt;
  barraSelecaoEl._btnFixar = btnFixar;
  barraSelecaoEl._btnRenomear = btnRenomear;
  barraSelecaoEl._btnApagar = btnApagar;
  const side = $("sideChats");
  side.parentElement.insertBefore(barraSelecaoEl, side);
}
function renderBarraSelecao() {
  montarBarraSelecao();
  const n = S.selected.size;
  barraSelecaoEl._txt.textContent = n === 1 ? "1 selecionada" : n + " selecionadas";
  const todosFixados = n > 0 && [...S.selected].every(id => S.chats.find(c => c.id === id)?.pinned);
  const travado = S.ops.fixandoLote || S.ops.apagandoLote;
  // Fixar / Desafixar: rótulo conforme o estado atual da seleção.
  const bf = barraSelecaoEl._btnFixar;
  bf.disabled = travado;
  bf.innerHTML = (S.ops.fixandoLote ? '<span class="spin"></span>' : ICONS.pin)
    + "<span>" + (todosFixados ? "Desafixar" : "Fixar") + "</span>";
  // Renomear: só faz sentido com exatamente uma conversa.
  const br = barraSelecaoEl._btnRenomear;
  br.disabled = n !== 1 || travado || !!S.renomeandoId;
  br.innerHTML = ICONS.edit + "<span>Renomear</span>";
  // Apagar.
  const ba = barraSelecaoEl._btnApagar;
  ba.disabled = travado;
  ba.innerHTML = (S.ops.apagandoLote ? '<span class="spin"></span>' : ICONS.trash)
    + "<span>Apagar</span>";
  barraSelecaoEl.style.display = S.selectMode ? "flex" : "none";
}

async function apagarSelecionados() {
  if (!S.selected.size || S.ops.apagandoLote) return;
  // Itens a apagar neste momento (título para mostrar no modal).
  let restantes = [...S.selected].map(id => ({ id, title: S.chats.find(c => c.id === id)?.title || "Conversa" }));
  // Loop de confirmação: se alguma falhar, o modal fica aberto com o
  // erro e dá para tentar de novo só as que faltam, ou cancelar.
  while (restantes.length) {
    const ok = await abrirConfirmacaoApagar(restantes);
    if (!ok) return; // cancelou: nada foi apagado, seleção mantida
    S.ops.apagandoLote = true;
    setConfirmApagando(true);
    renderBarraSelecao();
    const falharam = [];
    let apagadas = 0;
    try {
      // Uma só chamada com todos os IDs separados por vírgula, em vez
      // de um DELETE por conversa.
      for (const { id } of restantes) S.ops.apagando.add(id);
      renderLista();
      let d = null;
      try {
        d = await apiDelete("/api/ia/chats?ids=" + restantes.map(r => encodeURIComponent(r.id)).join(","));
      } catch (e) {
        // A chamada inteira falhou: nenhuma foi confirmada.
        falharam.push(...restantes.map(r => r.id));
      }
      if (d) {
        const okIds = new Set(d.apagados || []);
        for (const { id } of restantes) {
          if (!okIds.has(id)) continue;
          // Só some da tela depois que o backend confirmou.
          S.chats = S.chats.filter(c => c.id !== id);
          S.selected.delete(id);
          apagadas++;
          if (S.chatId === id) {
            S.chatId = null; S.localTitle = ""; S.messages = [];
            setHash(null); renderMensagens();
          }
        }
        falharam.push(...(d.falhos || []).map(f => f.id).filter(id => !okIds.has(id)));
        // Backend antigo sem a lista de resultados: nada foi confirmado.
        if (!d.apagados && !(d.falhos || []).length) {
          falharam.push(...restantes.map(r => r.id).filter(id => !okIds.has(id)));
        }
      }
    } finally {
      for (const { id } of restantes) S.ops.apagando.delete(id);
      S.ops.apagandoLote = false;
      setConfirmApagando(false);
      renderLista();
      renderBarraSelecao();
    }
    cacheAtualizar({ chats: S.chats });
    if (!falharam.length) {
      fecharModalConfirmacao();
      sairSelecao();
      mostrarToast(apagadas === 1 ? "Conversa apagada." : apagadas + " conversas apagadas.", "sucesso");
      return;
    }
    // Falha (total ou parcial): as que falharam continuam na lista e
    // selecionadas, para tentar de novo. O modal fica aberto com o erro.
    restantes = falharam.map(id => ({ id, title: S.chats.find(c => c.id === id)?.title || "Conversa" }));
    mostrarErroConfirm("Não consegui apagar " + falharam.length + " conversa(s). Verifique a conexão e tente de novo.");
    mostrarToast("Não consegui apagar " + falharam.length + " conversa(s).", "erro");
    renderLista();
    renderBarraSelecao();
  }
}

async function alternarFixarSelecionados() {
  if (S.ops.fixandoLote || !S.selected.size) return;
  const ids = [...S.selected];
  const novoValor = !ids.every(id => S.chats.find(c => c.id === id)?.pinned);
  S.ops.fixandoLote = true;
  renderBarraSelecao();
  let falharam = [];
  try {
    // Uma só chamada com todos os IDs separados por vírgula, em vez
    // de um PATCH por conversa.
    for (const id of ids) S.ops.fixando.add(id);
    renderLista();
    let d = null;
    try {
      d = await apiPatch("/api/ia/chats?ids=" + ids.map(id => encodeURIComponent(id)).join(","), { pinned: novoValor });
    } catch (e) {
      // A chamada inteira falhou: nenhuma foi confirmada.
      falharam = [...ids];
    }
    if (d) {
      const okIds = new Set((d.atualizados || []).map(m => m.id));
      for (const m of (d.atualizados || [])) {
        // O estado visual só muda depois da confirmação do backend.
        const c = S.chats.find(c => c.id === m.id);
        if (c) c.pinned = m.pinned ?? novoValor;
      }
      falharam = (d.falhos || []).map(f => f.id).filter(id => !okIds.has(id));
      // Backend antigo sem a lista de resultados: nada foi confirmado.
      if (!d.atualizados && !(d.falhos || []).length) falharam = [...ids];
    }
  } finally {
    for (const id of ids) S.ops.fixando.delete(id);
    S.ops.fixandoLote = false;
    renderLista();
    renderBarraSelecao();
  }
  cacheAtualizar({ chats: S.chats });
  if (!falharam.length) {
    mostrarToast(ids.length === 1
      ? (novoValor ? "Conversa fixada." : "Conversa desafixada.")
      : (novoValor ? ids.length + " conversas fixadas." : ids.length + " conversas desafixadas."), "sucesso");
  } else {
    mostrarToast("Não consegui " + (novoValor ? "fixar " : "desafixar ") + falharam.length + " conversa(s).", "erro");
  }
}

/* Renomear: editor dentro da lista, sem prompt() nativo. */
function iniciarRenomear(id) {
  if (!id || S.renomeandoId) return;
  const atual = S.chats.find(c => c.id === id);
  S.renomeandoId = id;
  S.renameValor = atual?.title || "";
  S.erroRename = null;
  renderLista();
  renderBarraSelecao();
  const input = document.querySelector(".chat-item-rename-input");
  if (input) { input.focus(); input.select(); }
}

function cancelarRenomear() {
  if (!S.renomeandoId && S.renameValor == null && !S.erroRename) return;
  S.renomeandoId = null;
  S.renameValor = null;
  S.erroRename = null;
  renderLista();
}

async function confirmarRenomear(id) {
  if (!id || S.ops.renomeando.has(id)) return;
  const input = document.querySelector(".chat-item-rename-input");
  const titulo = (input ? input.value : S.renameValor || "").trim().slice(0, 60);
  if (!titulo) {
    S.erroRename = "Digite um nome para a conversa.";
    renderLista();
    const inp = document.querySelector(".chat-item-rename-input");
    if (inp) inp.focus();
    return;
  }
  const atual = S.chats.find(c => c.id === id);
  if (atual && atual.title === titulo) { cancelarRenomear(); return; }
  S.ops.renomeando.add(id);
  renderLista();
  try {
    const d = await apiPatch("/api/ia/chats/" + encodeURIComponent(id), { title: titulo });
    const novo = d?.meta?.title || titulo;
    if (atual) atual.title = novo;
    if (S.chatId === id) { S.localTitle = novo; atualizarTopo(); }
    S.renomeandoId = null;
    S.renameValor = null;
    S.erroRename = null;
    cacheAtualizar({ chats: S.chats });
    sairSelecao();
    mostrarToast("Conversa renomeada.", "sucesso");
  } catch (e) {
    // Mantém o editor aberto com o texto digitado e mostra o erro nele.
    S.erroRename = "Não consegui renomear: " + e.message;
    mostrarToast("Não consegui renomear.", "erro");
  } finally {
    S.ops.renomeando.delete(id);
    renderLista();
    renderBarraSelecao();
    if (S.renomeandoId === id) {
      const inp = document.querySelector(".chat-item-rename-input");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }
  }
}

function garantirChatNaLista() {
  if (!S.chatId) return;
  if (!S.chats.some(c => c.id === S.chatId)) {
    S.chats.unshift({ id: S.chatId, title: S.localTitle || "Conversa", updatedAt: Date.now() });
  }
  renderLista();
  atualizarTopo();
}

async function carregarChats() {
  // Primeira carga sem cache: mostra o esqueleto até a API responder.
  if (!S.chats.length) {
    S.carregandoLista = true;
    renderLista();
  }
  try {
    const d = await apiGet("/api/ia/chats");
    S.chats = d.chats || [];
    S.erroLista = null;
  } catch (e) {
    S.erroLista = e.message || "erro";
    // Com a lista em cache na tela, só avisa; sem nada na tela, o
    // renderLista mostra o erro com o botão de tentar de novo.
    if (S.chats.length) mostrarToast("Não consegui atualizar a lista de conversas.", "erro");
  } finally {
    S.carregandoLista = false;
  }
  // Um chat que está numa pasta não volta para o histórico principal:
  // ele fica só dentro da pasta (o Worker já não manda os chats de
  // pasta aqui, e este trecho não recoloca o chat atual se ele é de pasta).
  if (S.chatId && S.messages.length && !S.projetoId && !S.chats.some(c => c.id === S.chatId)) {
    S.chats.unshift({ id: S.chatId, title: S.localTitle || "Conversa", updatedAt: Date.now() });
  }
  cacheAtualizar({ chats: S.chats });
  renderLista();
  atualizarTopo();
}

// Sair da tela de "Carregando o chat…": para o carregamento e abre a
// lista de conversas — o usuário nunca fica preso num chat que não abre.
function voltarParaLista() {
  S.carregandoChat = false;
  renderMensagens();
  abrirMenu();
}

async function abrirChat(chatId, forcar) {
  destravarSeTravado();
  fecharMenu();
  if (S.sending) {
    if (chatId !== S.chatId) alert("Aguarde a resposta terminar para trocar de conversa.");
    setHash(S.chatId);
    return;
  }
  // A conversa já está aberta e as mensagens na tela são as que o
  // servidor mandou: não busca de novo. Mas se ainda está carregando
  // (abertura pela URL com cache, por exemplo), busca sim — o chat da
  // URL carrega de verdade, em paralelo com a lista do menu.
  if (chatId === S.chatId && S.messages.length && !forcar && !S.carregandoChat) { setHash(chatId); return; }
  // Abrir/trocar de chat vai para o fim da conversa, na última mensagem.
  // Recarregar o MESMO chat (ex.: depois de um envio) também vai para o
  // fim, para o usuário ver a resposta chegando.
  if (chatId !== S.chatId) S.forcarFim = true;
  S.chatId = chatId; S.localTitle = "";
  // Abre o SSE único do chat (com tentativas) para receber em tempo
  // real — resposta da IA e mensagens de outros aparelhos na mesma
  // conta — mesmo só olhando, sem enviar nada.
  abrirStreamChatComTentativas(chatId, 3);
  // Sem cache de mensagens: elas vêm só do servidor, sempre. (O cache
  // local brigava com o servidor e duplicava as mensagens.)
  S.messages = [];
  setHash(chatId);
  S.carregandoChat = true;
  renderMensagens();
  // Só 2 tentativas de 15s: antes eram 4 e a tela ficava mais de 1 minuto
  // no "Carregando o chat…" quando o chat não abria.
  let ultimoErro = "";
  for (let i = 0; i < 2; i++) {
    try {
      const d = await apiGet("/api/ia/chats/" + encodeURIComponent(chatId));
      if (S.chatId !== chatId) return;
      // Um envio começou enquanto o chat carregava: não apaga a tela do
      // envio. O fim do envio recarrega a conversa completa.
      if (S.sending) { S.carregandoChat = false; S.chatPendenteRecarga = true; return; }
      S.messages = d.messages || [];
      // O servidor diz de qual pasta o chat é (meta.projetoId): o
      // projeto ativa sozinho ao entrar no chat, sem botão, e limpa
      // quando o chat não é de pasta nenhuma.
      const pid = d.meta && d.meta.projetoId ? String(d.meta.projetoId) : null;
      if (pid !== S.projetoId) {
        S.projetoId = pid;
        const proj = pid ? (listaProjetos || []).find(x => x && x.id === pid) : null;
        S.projetoNome = proj ? (proj.nome || "") : (pid ? S.projetoNome : "");
        if (pid && !proj) { try { carregarProjetos(); } catch {} }
        renderProjetoChip();
      }
      S.carregandoChat = false;
      S.forcarFim = true; // mensagens carregadas: vai para a última
      renderMensagens();
      carregarChats();
      return;
    } catch (e) {
      ultimoErro = (e && e.message) || "";
      if (S.chatId !== chatId) return;
      if (i < 1) await new Promise(r => setTimeout(r, 1500));
    }
  }
  S.carregandoChat = false;
  renderMensagens();
  addAviso("Não consegui abrir esta conversa agora." + (ultimoErro ? " Motivo: " + ultimoErro : "") + " Escolha outra conversa na lista.");
  // Não deixa o usuário preso no chat que não abriu: abre a lista de
  // conversas para ele escolher outra, sem precisar editar a URL.
  abrirMenu();
}

function novoChat() {
  destravarSeTravado();
  if (S.sending) {
    fecharMenu(); setHash(S.chatId);
    alert("Aguarde a resposta terminar.");
    return;
  }
  S.chatId = null; S.localTitle = ""; S.messages = []; S.carregandoChat = false; S.msgSel = -1; limparArquivo();
  setHash(null);
  fecharMenu();
  renderMensagens();
  carregarChats();
  carregarSugestoes();
}

function formatarTokens(n) {
  n = Number(n) || 0;
  if (n >= 1000000) return (n / 1000000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mi";
  if (n >= 1000) return (n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil";
  return String(n);
}

async function carregarUso() {
  try {
    const d = await apiGet("/api/ia/usage");
    const texto = `Tokens hoje: ${formatarTokens(d.usado)} de ${formatarTokens(d.limite)} por dia`;
    $("usageTxt").textContent = texto;
    cacheAtualizar({ uso: texto });
  } catch {}
}

/* ---------- Arquivo anexado ---------- */
function mostrarArquivo() {
  if (!S.pendingFile) return;
  $("fileChipName").textContent = "📎 " + S.pendingFile.name;
  $("fileChip").classList.remove("hidden");
}
function limparArquivo() {
  S.pendingFile = null;
  $("fileChip").classList.add("hidden");
  $("fileInput").value = "";
}
function selecionarArquivo(file) {
  if (!file) return;
  if (file.size > MAX_UPLOAD) { alert("Arquivo muito grande (máximo 20 MB)."); $("fileInput").value = ""; return; }
  S.pendingFile = file;
  mostrarArquivo();
}
async function subirArquivo(file) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("filename", file.name);
  fd.append("filetype", file.type || "application/octet-stream");
  const r = await fetch(`${API}/api/ia/upload?tokenid=${encodeURIComponent(await token())}`, { method: "POST", body: fd });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false || !d.file?.id) throw new Error(d.erro || "Erro " + r.status);
  return d.file;
}

/* ---------- Parar e continuar ---------- */
let travaDesde = 0;
// Envios em paralelo: cada envio tem o seu controle. O botão de parar
// aparece sempre que há pelo menos 1 envio ativo (1 ou 10) e para
// TODOS de uma vez — e o botão de enviar fica sempre disponível, para
// mandar a próxima mensagem enquanto a outra gera.
const controlesEnvio = new Set();
function atualizarBotoesEnvio() {
  const b = $("btnSend"), p = $("btnParar");
  if (b) b.disabled = !!S.uploading;
  if (p) p.classList.toggle("hidden", S.enviosAtivos < 1);
}
function atualizarIndicadorMultiplo() {
  // 2 ou mais tarefas ao mesmo tempo: mostra isso embaixo do campo, no
  // lugar do texto do passo (que volta a aparecer com 1 só).
  if (S.enviosAtivos >= 2) $("stepsTxt").textContent = "Fazendo " + S.enviosAtivos + " tarefas ao mesmo tempo";
  else if (!S.statusFixo) $("stepsTxt").textContent = "";
}
function envioComecou(ctrl) {
  S.enviosAtivos++;
  S.sending = true;
  if (ctrl) controlesEnvio.add(ctrl);
  atualizarBotoesEnvio();
  atualizarIndicadorMultiplo();
}
function envioTerminou(ctrl) {
  // Se este envio já foi descontado (ex.: destravamento geral zerou o
  // contador e limpou o registro), não mexe no contador — senão zeraria
  // o envio que começou depois dele.
  if (ctrl && !controlesEnvio.has(ctrl)) { atualizarBotoesEnvio(); atualizarIndicadorMultiplo(); return; }
  if (ctrl) controlesEnvio.delete(ctrl);
  S.enviosAtivos = Math.max(0, S.enviosAtivos - 1);
  S.sending = S.enviosAtivos > 0;
  atualizarBotoesEnvio();
  atualizarIndicadorMultiplo();
}
function pararEnvio() {
  // Para TODOS os envios ativos (1 ou 10): aborta o fetch de cada um,
  // erra o stream local de cada um (para o loop de leitura sair) e
  // limpa a tela na hora, sem depender do servidor responder.
  if (S.enviosAtivos < 1 && controlesEnvio.size === 0) return;
  for (const c of [...controlesEnvio]) { try { c.abort(); } catch {} }
  for (const tid of [...tarefasLocais]) {
    const ctrl = streamsPorTarefa.get(tid);
    if (ctrl) { try { ctrl.error(new DOMException("Abortado", "AbortError")); } catch {} }
    streamsPorTarefa.delete(tid);
  }
  tarefasLocais.clear();
  controlesEnvio.clear();
  S.enviosAtivos = 0; S.sending = false; S.uploading = false; travaDesde = 0;
  atualizarBotoesEnvio();
  removerDigitando();
  esconderArte();
  if (!S.statusFixo) $("stepsTxt").textContent = "";
  addAviso("Resposta interrompida.");
  mostrarContinuar();
}
function novoIdChat() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16); });
}
// Tempo máximo que o envio pode ficar "travado" (sending=true) sem resposta
// nem erro antes de ser considerado preso e destravado automaticamente.
// Fica acima do tempo interno que o backend já reserva para IA/imagens.
const TEMPO_MAX_TRAVADO = 150000;

function mostrarContinuar() {
  // Evita empilhar vários botões "Continuar" se o usuário tentar
  // enviar de novo e falhar de novo antes de clicar no anterior.
  if ($("messages").querySelector(".btn-continuar")) return;
  const b = el("button", "btn btn-continuar", "▶ Continuar");
  b.type = "button";
  b.style.cssText = "align-self:flex-start;flex-shrink:0";
  // "Continuar" reenvia a última pergunta de verdade do usuário: mandar
  // o texto "Continue de onde parou." como mensagem sujava a conversa e
  // a IA passava a responder isso até para um simples "oi".
  b.onclick = () => {
    if (S.sending) return;
    b.remove();
    reenviarUltimaPergunta();
  };
  const estavaNoFim = pertoDoFim($("messages"));
  $("messages").appendChild(b);
  if (estavaNoFim) $("messages").scrollTop = $("messages").scrollHeight;
}

// Se o envio ficar "travado" por tempo demais (a aba ficou em segundo
// plano, o celular dormiu, a conexão caiu sem avisar o navegador etc.),
// destrava a tela sozinho em vez de exigir que o usuário recarregue a
// página para voltar a clicar em qualquer coisa.
function destravarSeTravado() {
  if (!S.sending || !travaDesde) return;
  if (Date.now() - travaDesde < TEMPO_MAX_TRAVADO) return;
  for (const c of [...controlesEnvio]) { try { c.abort(); } catch {} }
  controlesEnvio.clear();
  S.enviosAtivos = 0; S.sending = false; S.uploading = false; travaDesde = 0;
  atualizarBotoesEnvio();
  removerDigitando();
  esconderArte();
  $("stepsTxt").textContent = "";
  addAviso("A conexão ficou parada por um tempo e eu destravei a tela. Tente enviar de novo.");
  mostrarContinuar();
}

/* ---------- Continuar de onde parou ----------
   Quando a resposta corta no meio (limite de subrequisições do
   Cloudflare), o pedaço já respondido volta como respostaParcial para
   o Worker continuar dele em vez de recomeçar. E o front continua
   sozinho até 3 vezes, sem esperar o botão Continuar. */
let parcialContinuar = "";
let cortouSubrequest = false;
let querAutoContinuar = false;
let autoContinuarN = 0;
const MAX_AUTO_CONTINUAR = 15;
let enviarComParcial = false;

/* ---------- Ponte da IA reserva (WebSim) ----------
   Quando os neurons acabam e a reserva no servidor não responde, o
   Worker manda o erro de neurons com usarPonte + treino + historico.
   A ponte é uma página invisível no projeto WebSim que roda a IA no
   navegador (window.websim.chat.completions) e fala por postMessage.
   Nada aqui fala "reserva" para o usuário: a resposta da ponte aparece
   como qualquer resposta da IA, e é gravada no Firebase pelo Worker. */
const PONTE_URL = "https://kloewa.on.websim.com/api/ponte";
const PONTE_ORIGEM = "https://kloewa.on.websim.com";
let ponteIframe = null, pontePronta = false;
const pontePendentes = new Map();
const ponteEspera = [];
let ponteSeq = 0;

function garantirPonte() {
  if (ponteIframe) return ponteIframe;
  const f = document.createElement("iframe");
  f.src = PONTE_URL;
  f.style.display = "none";
  f.setAttribute("aria-hidden", "true");
  f.tabIndex = -1;
  document.body.appendChild(f);
  ponteIframe = f;
  return f;
}

window.addEventListener("message", (ev) => {
  if (ev.origin !== PONTE_ORIGEM) return;
  const d = ev.data || {};
  if (d.tipo === "kloewa-ponte-pronta") {
    pontePronta = true;
    for (const r of ponteEspera.splice(0)) { try { r(); } catch {} }
    return;
  }
  if ((d.tipo === "kloewa-resposta" || d.tipo === "kloewa-erro") && d.id) {
    const p = pontePendentes.get(d.id);
    if (!p) return;
    pontePendentes.delete(d.id);
    clearTimeout(p.timer);
    if (d.tipo === "kloewa-resposta") p.ok(d.texto || "");
    else p.erro(new Error(d.erro || "A ponte falhou."));
  }
});

function ponteEsperarPronta(timeoutMs) {
  if (pontePronta) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const i = ponteEspera.indexOf(res);
      if (i >= 0) ponteEspera.splice(i, 1);
      reject(new Error("A ponte não carregou."));
    }, timeoutMs);
    const res = () => { clearTimeout(timer); resolve(); };
    ponteEspera.push(res);
  });
}

// Chama a ponte: treino = prompt do sistema (plano atual), historico =
// últimas mensagens (sem a atual), mensagem = a pergunta dele.
// Devolve o texto da resposta. Timeout de 60s.
async function chamarPonte(treino, historico, mensagem) {
  garantirPonte();
  await ponteEsperarPronta(15000);
  const mensagens = [];
  if (treino) mensagens.push({ role: "system", content: treino });
  for (const m of (historico || [])) {
    if (m && m.role && m.content) mensagens.push({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 4000) });
  }
  mensagens.push({ role: "user", content: mensagem });
  const id = "chat-" + (++ponteSeq) + "-" + Date.now();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pontePendentes.delete(id); reject(new Error("A ponte demorou demais.")); }, 60000);
    pontePendentes.set(id, { ok: (t) => resolve(t), erro: (e) => reject(e), timer });
    ponteIframe.contentWindow.postMessage({ tipo: "kloewa-chat", id, mensagens }, PONTE_ORIGEM);
  });
}

/* ---------- Envio (streaming SSE) ---------- */
async function enviarMensagem() {
  destravarSeTravado();
  // Enviar de novo enquanto uma resposta gera: liberado (o bloqueio
  // antigo era o que impedia duas tarefas ao mesmo tempo). O envio de
  // arquivo continua bloqueando, porque o arquivo é um só por vez.
  if (S.uploading) return;

  // ⭐ Garante sessão ativa antes de qualquer coisa
  if (!auth.currentUser) {
    addAviso("Sessão expirada. Faça login novamente.");
    if (EM_IFRAME) {
      avisarPai("kloewa-ia-need-login");
    } else {
      setTimeout(() => location.replace(LOGIN_URL), 1200);
    }
    return;
  }

  const msg = $("inputMsg").value.trim();
  const file = S.pendingFile;
  if (!msg && !file) return;
  const meuControle = new AbortController();
  envioComecou(meuControle);
  travaDesde = Date.now(); fecharMenu();
  // Teto de segurança: mesmo que o navegador não detecte a queda da
  // conexão (fetch() pode ficar pendurado para sempre nesse caso), isto
  // garante que o envio sempre acaba se destravando e liberando a tela.
  const travaMs = setTimeout(() => { try { meuControle.abort(); } catch {} }, TEMPO_MAX_TRAVADO);
  let msgDiv = null, full = "", concluiu = false, falhou = false, emSegundoPlano = false, precisaRecarregar = false, rejeitadoPlano = false, ponteTentada = false; $("stepsTxt").textContent = ""; S.statusFixo = false;

  let fileId;
  if (file) {
    S.uploading = true; atualizarBotoesEnvio(); $("stepsTxt").textContent = "📤 Enviando arquivo para o Workspace...";
    try {
      fileId = (await subirArquivo(file)).id;
    } catch (e) {
      alert("Erro ao enviar arquivo: " + e.message);
      S.uploading = false; travaDesde = 0; clearTimeout(travaMs); envioTerminou(meuControle); $("stepsTxt").textContent = "";
      return;
    } finally {
      S.uploading = false; atualizarBotoesEnvio();
    }
    $("stepsTxt").textContent = "";
  }

  // Conversa nova: o id nasce aqui, no aparelho, para dois envios
  // seguidos caírem na mesma conversa (o servidor aceita o id que vem
  // no pedido e devolve o mesmo no evento chatId). Antes o id nascia
  // no servidor e o segundo envio criaria outra conversa.
  const chatNovo = !S.chatId;
  if (chatNovo) S.localTitle = (msg || (file ? file.name : "") || "Conversa").slice(0, 60);
  if (chatNovo) { S.chatId = novoIdChat(); setHash(S.chatId); }

  // Enviar vai para o fim (ver a resposta chegando), mesmo que o usuário
  // estivesse lendo mensagens antigas.
  S.forcarFim = true;
  addMensagem("user", msg || (file ? `(arquivo: ${file.name})` : ""), file ? { anexo: { fileName: file.name } } : undefined);
  const msgUsuarioObj = S.messages[S.messages.length - 1];
  // A resposta deste envio entra logo depois da pergunta dele em
  // S.messages (não no fim): com dois envios ao mesmo tempo, o fim
  // seria a ordem errada. A chave é o objeto da mensagem, que não
  // muda quando outra resposta entra no meio.
  // Várias respostas para uma pergunta: cada parte entra logo depois da
  // anterior (não todas logo depois da pergunta, que inverteria a ordem).
  let qtdRespostas = 0;
  const inserirResposta = (conteudo) => {
    const r = { role: "assistant", content: conteudo, ts: Date.now() };
    const pos = S.messages.indexOf(msgUsuarioObj);
    if (pos >= 0) S.messages.splice(pos + 1 + qtdRespostas, 0, r);
    else S.messages.push(r);
    qtdRespostas++;
  };
  // Sai do "segundo plano" só deste envio (o aviso global só some
  // quando nenhum envio estiver mais em segundo plano).
  const sairSegundoPlano = () => { if (emSegundoPlano) { emSegundoPlano = false; S.segundoPlanoN = Math.max(0, S.segundoPlanoN - 1); S.respostaEmSegundoPlano = S.segundoPlanoN > 0; } };
  $("inputMsg").value = ""; $("inputMsg").style.height = "auto";
  limparArquivo();
  mostrarDigitando();

  // Edição / gerar de novo: diz ao Worker qual mensagem foi cortada para
  // ele cortar o histórico guardado no mesmo ponto (id quando tem, senão o índice).
  const editar = editarPendente;
  editarPendente = null;
  const body = {
    chatId: S.chatId || undefined,
    message: msg,
    fileId: fileId || undefined,
    projetoId: S.projetoId || undefined,
    telaCompartilhada: telaCompartilhadaCodeIA(),
    ...(editar && editar.id ? { editarId: editar.id } : {}),
    ...(editar && Number.isInteger(editar.indice) ? { editarIndice: editar.indice } : {}),
    // Continua de onde parou: o pedaço já respondido vai como
    // respostaParcial para o Worker continuar dele. É uma atualização
    // da resposta que já está no ar, não uma mensagem nova — por isso
    // vai o continuacao: true junto.
    ...(enviarComParcial && parcialContinuar ? { respostaParcial: parcialContinuar, continuacao: true } : {}),
    mode: /(^|[^\p{L}])(crie|criar|gerar|gere|html|css|js|programa|c[óo]digo|site|app)(?![\p{L}])/iu.test(msg) ? "code" : undefined,
    ...(window.__workspaceContext ? {
      context: window.__workspaceContext.context,
      metadata: window.__workspaceContext.metadata
    } : {})
  };
  // O parcial foi consumido (ou descartado, se era mensagem nova).
  // Mensagem nova zera o contador de continuações automáticas.
  const eraContinuacao = enviarComParcial && !!parcialContinuar;
  enviarComParcial = false;
  parcialContinuar = "";
  if (!eraContinuacao) { autoContinuarN = 0; querAutoContinuar = false; cortouSubrequest = false; }

  try {
    const tokenid = await token();
    const resp = await enviarChat(tokenid, body, meuControle.signal);
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      // O servidor recusou o envio (ex.: plano gratuito tentando uma
      // segunda tarefa ao mesmo tempo): a mensagem dele vai para o
      // chat como resposta, sem o "interrompida" genérico. O botão
      // "Continuar" não aparece nesse caso (tentar de novo daria o
      // mesmo erro).
      falhou = true;
      if (resp.status === 429) rejeitadoPlano = true;
      addMensagem("assistant", err.erro || "Erro " + resp.status);
    } else {

    const reader = resp.body.getReader();
    const dec = new TextDecoder();
    let buf = "";

    const appendDelta = (text) => {
      // Cada texto que chega tira os pontinhos e o texto do passo, e
      // pinta na hora: a resposta aparece palavra por palavra, sem
      // esperar o texto inteiro nem o próximo quadro da tela.
      removerDigitando();
      if (S.enviosAtivos < 2) $("stepsTxt").textContent = "";
      if (!msgDiv) {
        msgDiv = el("div", "ia-msg assistant");
        bolhasAoVivo.set(msgUsuarioObj, msgDiv);
        $("messages").appendChild(msgDiv);
      }
      const estavaNoFim = pertoDoFim($("messages"));
      full += text;
      renderConteudoIA(msgDiv, full);
      if (estavaNoFim) $("messages").scrollTop = $("messages").scrollHeight;
    };

    while (true) {
      travaDesde = Date.now(); // ainda está progredindo: adia o teto de segurança
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const partes = buf.split("\n\n"); buf = partes.pop() || "";
      for (const p of partes) {
        let ev = "message", data = "";
        for (const l of p.split("\n")) {
          if (l.startsWith("event: ")) ev = l.slice(7).trim();
          else if (l.startsWith("data: ")) data += (data ? "\n" : "") + l.slice(6);
        }
        if (!data) continue;
        try {
          const obj = JSON.parse(data);
          if (ev === "chatId") { S.chatId = obj.chatId; setHash(obj.chatId); garantirChatNaLista(); }
          else if (ev === "fundo") {
            // A tarefa foi para um trabalhador (NDC) e roda em segundo plano:
            // não mostra os textos intermediários, só o aviso.
            emSegundoPlano = true;
            S.segundoPlanoN++; S.respostaEmSegundoPlano = true;
            if (S.enviosAtivos < 2) $("stepsTxt").textContent = "Rodando em segundo plano…";
            // Mostra a linha "rodando em segundo plano" embaixo da mensagem
            // do usuário (a resposta ainda não chegou ao vivo).
            renderMensagens();
            mostrarDigitando();
          }
          else if (ev === "chatAtualizado") {
            // O servidor avisou que o chat mudou: atualiza a lista.
            carregarChats();
          }
          else if (ev === "step") {
            if (emSegundoPlano) continue;
            // A IA parou o texto para trabalhar (ex.: um plugin): mostra
            // "digitando" de novo até o próximo texto chegar. Com 2 ou
            // mais tarefas ao mesmo tempo, o texto do passo não apaga o
            // indicador de "Fazendo N tarefas ao mesmo tempo".
            if (S.enviosAtivos < 2) $("stepsTxt").textContent = obj.text || "";
            mostrarDigitando();
          }
          else if (ev === "status") {
            // Confirmação do agendamento: fica na linha embaixo do campo
            // até a próxima mensagem (não some no fim da resposta).
            S.statusFixo = true;
            $("stepsTxt").textContent = obj.text || "";
          }
          else if (ev === "arte") { removerDigitando(); atualizarArte(obj); }
          else if (ev === "nova_resposta") {
            // A IA vai dar uma segunda resposta para a mesma pergunta
            // (ex.: o resultado do ping depois do "Ok, vou fazer..."):
            // fecha o balão atual como uma mensagem pronta e o próximo
            // delta abre outro balão, embaixo dele.
            if (full) { inserirResposta(limparTextoIA(full)); full = ""; }
            if (msgDiv) { bolhasAoVivo.delete(msgUsuarioObj); msgDiv = null; }
            mostrarDigitando();
          }
          else if (ev === "delta") {
            if (emSegundoPlano) continue;
            if (obj.text.includes("[IMAGE]")) esconderArte();
            appendDelta(obj.text);
          }
          else if (ev === "warn") addAviso(obj.erro);
          else if (ev === "error") {
            // Neurons acabaram e a reserva no servidor falhou: tenta a
            // ponte no navegador antes de mostrar o erro. A resposta da
            // ponte entra como a resposta normal (nada de "reserva" na
            // tela) e é gravada no Firebase. Se a ponte falhar, cai no
            // erro normal abaixo.
            if (obj.codigo === "neurons" && obj.usarPonte && !ponteTentada) {
              ponteTentada = true;
              try {
                const textoPonte = await chamarPonte(obj.treino || "", obj.historico || [], obj.mensagem || msg);
                if (textoPonte && textoPonte.trim()) {
                  appendDelta(textoPonte);
                  try { await apiPost("/api/ia/chat/salvar-ponte", { chatId: S.chatId, texto: limparTextoIA(full) }); } catch {}
                  concluiu = true;
                  continue;
                }
              } catch {}
            }
            // Limite de subrequisições: a resposta cortou no meio.
            // Não mostra o erro ainda: o pedaço já respondido vai
            // voltar como respostaParcial e o front continua sozinho
            // (até 3 vezes). Só mostra o erro e o botão Continuar
            // quando acabarem as continuações automáticas.
            if (obj.codigo === "subrequests") {
              cortouSubrequest = true;
              if (autoContinuarN < MAX_AUTO_CONTINUAR) {
                autoContinuarN++;
                querAutoContinuar = true;
                concluiu = true;
                if (S.enviosAtivos < 2) $("stepsTxt").textContent = "Continuando de onde parou...";
                mostrarDigitando();
                continue;
              }
            }
            falhou = true;
            sairSegundoPlano();
            esconderArte();
            if (full) { inserirResposta(full); full = ""; }
            bolhasAoVivo.delete(msgUsuarioObj);
            msgDiv = null;
            // Detalhes do erro: o código e o detalhe técnico vão num
            // bloco expansível embaixo da mensagem, para copiar e
            // mandar para quem for corrigir.
            addMensagem("assistant", "Erro: " + obj.erro, { erroDetalhe: { codigo: obj.codigo || "", detalhe: obj.detalhe || "", hora: new Date().toISOString() } });
          }
          else if (ev === "done") {
            esconderArte();
            sairSegundoPlano();
            if (!S.statusFixo && S.enviosAtivos < 2) $("stepsTxt").textContent = "";
            concluiu = true;
            // Via trabalhador, nada chegou ao vivo: busca a resposta pronta.
            if (emSegundoPlano && !full) precisaRecarregar = true;
          }
        } catch {}
      }
    }
    if (msgDiv) renderConteudoIA(msgDiv, limparTextoIA(full));
    if (full) {
      inserirResposta(limparTextoIA(full));
      bolhasAoVivo.delete(msgUsuarioObj);
      // A resposta chegou ao vivo num balão solto: reconstrói a tela para
      // o botão de copiar aparecer embaixo dela também.
      renderMensagens();
    }
    // A resposta veio de um trabalhador em segundo plano e nada chegou ao
    // vivo: carrega a conversa pronta do servidor para mostrar a resposta.
    if (precisaRecarregar && S.chatId) {
      try {
        await new Promise(r => setTimeout(r, 800));
        const d = await apiGet("/api/ia/chats/" + encodeURIComponent(S.chatId));
        if (d && Array.isArray(d.messages) && d.messages.length) { S.messages = d.messages; renderMensagens(); }
      } catch {}
    }
    }
  } catch (e) {
    if (full) inserirResposta(full);
    if (!meuControle.signal.aborted) {
      // "Failed to fetch" é o texto genérico que o navegador dá para
      // qualquer falha de rede (sem internet, DNS, CORS, servidor fora
      // do ar etc.) — trocamos por algo que a pessoa entenda, sem
      // esconder que algo deu errado de verdade.
      const bruto = e && e.message ? e.message : "";
      const semInternet = typeof navigator !== "undefined" && navigator.onLine === false;
      const detalhe = semInternet
        ? "sem conexão com a internet"
        : /Failed to fetch|NetworkError|Load failed/i.test(bruto)
          ? "não consegui falar com o servidor agora"
          : bruto || "erro desconhecido";
      addMensagem("assistant", "A resposta foi interrompida (" + detalhe + ").");
    }
  } finally {
    clearTimeout(travaMs);
    removerDigitando();
    esconderArte();
    sairSegundoPlano();
    bolhasAoVivo.delete(msgUsuarioObj);
    envioTerminou(meuControle);
    travaDesde = 0; if (!S.statusFixo) $("stepsTxt").textContent = "";
    // Cortou no meio (subrequests): guarda o pedaço já respondido
    // para o próximo envio continuar dele.
    if (cortouSubrequest) {
      if (full && full.trim()) parcialContinuar = limparTextoIA(full);
      cortouSubrequest = false;
    }
    // Continua sozinho, sem esperar o botão Continuar. Se outro envio
    // estiver rodando, mostra o botão em vez de continuar por cima.
    if (querAutoContinuar) {
      querAutoContinuar = false;
      if (!S.sending) reenviarUltimaPergunta();
      else mostrarContinuar();
    }
    if ((!concluiu || falhou) && !rejeitadoPlano) mostrarContinuar();
    carregarChats(); carregarUso();
    // A conversa estava carregando quando o envio começou e o carregamento
    // foi pulado para não apagar a tela: busca a conversa completa agora.
    // Só se nenhum outro envio estiver rodando (abrirChat bloqueia a
    // troca enquanto há envio ativo).
    if (S.chatPendenteRecarga && S.chatId && !S.sending) { S.chatPendenteRecarga = false; abrirChat(S.chatId, true); }
  }
}

/* ---------- Inicialização ---------- */
montarBarraSelecao();
barraSelecaoEl.style.display = "none";

onAuthStateChanged(auth, async u => {
  S.user = u;
  // Link público de artefato (#artefato=<id>): abre o visualizador sem
  // exigir login — qualquer pessoa abre o link.
  const artId = artefatoIdDaUrl();
  if (artId) {
    if (u) { renderMensagens(); carregarChats(); carregarUso(); }
    abrirArtefato(artId);
    return;
  }
  if (!u) {
    if (EM_IFRAME) {
      avisarPai("kloewa-ia-need-login");
    } else {
      location.replace(LOGIN_URL);
    }
    return;
  }
  // Mostra a tela na hora — não espera o servidor. A lista de conversas
  // e o uso carregam em segundo plano, sem travar a abertura do chat
  // nem o envio de mensagem nova.
  renderMensagens();
  carregarSugestoes();
  carregarChats(); carregarUso();
  verificarBannerComerciais();
  verificarPopupCli();
  concluirOAuthPortOS();
  concluirOAuthTuya();
  concluirOAuthGoogle();
  concluirOAuthYoutube();
  const h = chatIdDaUrl();
  if (h) abrirChat(h);
  else abrirChat(CHAT_PRINCIPAL_ID);
});

window.addEventListener("hashchange", () => {
  const artId = artefatoIdDaUrl();
  if (artId) { abrirArtefato(artId); return; }
  fecharArtefato();
  const h = chatIdDaUrl();
  if (h && h !== S.chatId) abrirChat(h);
  else if (!h && S.chatId) novoChat();
});

// A aba volta a ficar visível (o usuário trocou de app, destravou o
// celular, voltou de segundo plano...): se um envio tinha ficado
// travado nesse meio tempo, destrava sozinho e atualiza silenciosamente
// a lista de conversas e o uso, sem mexer na conversa que já está aberta.
function aoVoltarAFicarVisivel() {
  if (document.visibilityState !== "visible") return;
  destravarSeTravado();
  if (S.user) { carregarChats(); carregarUso(); }
}
document.addEventListener("visibilitychange", aoVoltarAFicarVisivel);
window.addEventListener("pageshow", aoVoltarAFicarVisivel);
window.addEventListener("online", aoVoltarAFicarVisivel);

// Liga um botão sem quebrar o resto se o elemento não existir (ex.:
// HTML antigo em cache com o app.js novo depois de um deploy).
function ligar(id, fn) { const e = $(id); if (e) e.onclick = fn; }

ligar("btnMenu", abrirMenu);

ligar("btnMenuConectores", abrirConectoresDoMenu);
ligar("btnMenuConfig", abrirConfigDoMenu);
ligar("btnMenuProjetos", abrirProjetosDoMenu);
// "Fazer o plano": abre a página de assinatura levando a IA em voltar=,
// para voltar para o chat depois do pagamento.
ligar("btnMenuPlano", () => { fecharMenu(); window.location.href = "/assinaturas/?voltar=" + encodeURIComponent(location.href); });
ligar("btnVoltarProjetos", voltarProjetos);
ligar("btnCriarProjeto", criarProjeto);
ligar("btnIconeNovoProjeto", abrirSeletorIconeParaCriar);
ligar("btnBuscarIcone", buscarIconesPicker);
ligar("btnVoltarDetalheProjeto", voltarListaProjetos);
ligar("btnNovoChatProjeto", novoChatProjeto);
ligar("btnMudarIconeProjeto", () => { if (projetoDetalheId) abrirSeletorIconeParaMudar(projetoDetalheId); });
(function () {
  const inp = $("txtBuscarIcone");
  if (inp) inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); buscarIconesPicker(); } });
  const nome = $("txtNovoProjeto");
  if (nome) nome.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); criarProjeto(); } });
})();
ligar("projetoChipX", sairProjeto);
const _txtNovoProjeto = $("txtNovoProjeto");
if (_txtNovoProjeto) _txtNovoProjeto.addEventListener("keydown", (e) => { if (e.key === "Enter") criarProjeto(); });
ligar("btnVoltarConectores", fecharConectores);
ligar("btnConnTentar", carregarConectores);
ligar("btnVoltarConfig", fecharConfig);
ligar("btnCfgConectores", () => { fecharConfig(); abrirConectores(); });
ligar("btnCfgFuso", () => { fecharConfig(); abrirFuso(); });
ligar("btnVoltarFuso", fecharFuso);
ligar("btnCfgPersonalizacao", () => { fecharConfig(); abrirPersonalizacao(); });
ligar("btnVoltarPersonalizacao", fecharPersonalizacao);
ligar("btnSalvarPersonalizacao", salvarPersonalizacao);
ligar("btnCfgAparencia", () => { fecharConfig(); abrirAparencia(); });
ligar("btnVoltarAparencia", fecharAparencia);
// Carteiras: abre a página /pay/ (assinaturas e cartões salvos).
ligar("btnCfgCarteiras", () => { fecharConfig(); window.location.href = "/pay/"; });
// Notificações: abre a página de interruptores; banner comercial.
ligar("btnCfgNotificacoes", () => { fecharConfig(); abrirNotificacoes(); });
ligar("btnVoltarNotificacoes", fecharNotificacoes);
ligar("btnNotifCalendario", () => alternarNotificacao("calendario", $("btnNotifCalendario")));
ligar("btnNotifCuriosidades", () => alternarNotificacao("curiosidades", $("btnNotifCuriosidades")));
ligar("btnNotifComerciais", () => alternarNotificacao("comerciais", $("btnNotifComerciais")));
ligar("btnBannerPermitir", () => responderBannerComerciais(true));
ligar("btnBannerRecusar", () => responderBannerComerciais(false));
// Popup do CLI + "Instalar CLI" nas Configurações: abrem a
// documentação já na aba do CLI (/docs.html#cli).
ligar("btnPopupCliSim", () => responderPopupCli(true));
ligar("btnPopupCliNao", () => responderPopupCli(false));
ligar("btnPopupCliFechar", fecharPopupCli);
ligar("btnCfgCli", () => { fecharConfig(); abrirDocsCli(); });
// Artefato (link público #artefato=<id>): visualizador + ZIP + renovar.
ligar("btnVoltarArtefato", voltarParaChat);
ligar("btnArtefatoVoltarChat", voltarParaChat);
ligar("btnBaixarZip", baixarZipArtefato);
ligar("btnRenovarArtefato", renovarArtefato);
// Seletores próprios (não o dropdown nativo): criados antes do wiring,
// porque o onchange é uma propriedade do componente.
criarSeletor($("selFuso"), [], "America/Sao_Paulo");
criarSeletor($("selModo"), [
  { value: "normal", label: "Normal (padrão)" },
  { value: "rapido", label: "Rápido (respostas curtas e diretas)" },
  { value: "pensar", label: "Pensar mais (respostas mais completas, modelo mais forte)" }
], "normal");
criarSeletor($("selTema"), [
  { value: "escuro", label: "Escuro" },
  { value: "claro", label: "Claro" }
], "escuro");
criarSeletor($("selFonte"), [
  { value: "pequena", label: "Pequena" },
  { value: "normal", label: "Normal" },
  { value: "grande", label: "Grande" }
], "normal");
const _selTema = $("selTema");
if (_selTema) _selTema.onchange = salvarAparencia;
const _selFonte = $("selFonte");
if (_selFonte) _selFonte.onchange = salvarAparencia;
// A aparência é do aparelho: aplica na inicialização, antes de tudo.
aplicarAparencia();
// A página foi aberta pelo shell antes do app.js carregar (o menu abre
// sem esperar a API): carrega os dados agora, senão ela fica vazia.
if ($("paginaConectores") && !$("paginaConectores").classList.contains("hidden")) carregarConectores();
if ($("paginaProjetos") && !$("paginaProjetos").classList.contains("hidden")) carregarProjetos();
if ($("paginaConfig") && !$("paginaConfig").classList.contains("hidden")) carregarConfig();
if ($("paginaFuso") && !$("paginaFuso").classList.contains("hidden")) carregarConfig();
if ($("paginaPersonalizacao") && !$("paginaPersonalizacao").classList.contains("hidden")) carregarPersonalizacao();
if ($("paginaAparencia") && !$("paginaAparencia").classList.contains("hidden")) aplicarAparencia();
if ($("paginaNotificacoes") && !$("paginaNotificacoes").classList.contains("hidden")) carregarNotificacoes();
ligar("btnCloseMenu", fecharMenu);
ligar("backdrop", fecharMenu);
ligar("btnConfirmCancelar", cancelarConfirmacao);
ligar("btnConfirmApagar", confirmarConfirmacao);
const _modalConfirm = $("confirmModal");
if (_modalConfirm) _modalConfirm.addEventListener("click", e => {
  if (e.target === _modalConfirm && !S.ops.apagandoLote) cancelarConfirmacao();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    const modalConfirm = $("confirmModal");
    if (modalConfirm && modalConfirm.classList.contains("open")) {
      if (!S.ops.apagandoLote) cancelarConfirmacao();
      return;
    }
    if (S.renomeandoId) { cancelarRenomear(); return; }
    if (seletorAberto) { fecharSeletores(); return; }
    if (editandoIdx >= 0) { editandoIdx = -1; editarRascunho = null; renderMensagens(); return; }
    if (S.msgSel >= 0) { fecharSelecaoMsg(); return; }
    if (S.selectMode) { sairSelecao(); return; }
    if (document.getElementById("viewer-react-container")) fecharViewerReact();
    else if ($("paginaPersonalizacao") && !$("paginaPersonalizacao").classList.contains("hidden")) fecharPersonalizacao();
    else if ($("paginaAparencia") && !$("paginaAparencia").classList.contains("hidden")) fecharAparencia();
    else if ($("paginaFuso") && !$("paginaFuso").classList.contains("hidden")) fecharFuso();
    else if ($("paginaConfig") && !$("paginaConfig").classList.contains("hidden")) fecharConfig();
    else if ($("paginaConectores") && !$("paginaConectores").classList.contains("hidden")) fecharConectores();
    else { fecharMenu(); }
  }
});

ligar("btnNewChat", novoChat);
ligar("btnChatPrincipal", () => abrirChat(CHAT_PRINCIPAL_ID));
ligar("btnSend", () => enviarMensagem());
ligar("btnParar", () => pararEnvio());
ligar("btnAttach", () => { const f = $("fileInput"); if (f) f.click(); });
const _fileInput = $("fileInput");
if (_fileInput) _fileInput.addEventListener("change", e => selecionarArquivo(e.target.files[0]));
const _inputMsg = $("inputMsg");
if (_inputMsg) {
  _inputMsg.addEventListener("input", e => {
    const t = e.target;
    t.style.height = "auto";
    t.style.height = Math.min(t.scrollHeight, 160) + "px";
  });
  _inputMsg.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviarMensagem(); }
  });
}
ligar("fileChipRemove", limparArquivo);

/* ============================================================
   🔧 MODO INCORPORADO (iframe) — v2
   ============================================================ */
(function modoIncorporado() {
  window.__workspaceContext = null;

  window.addEventListener("message", (ev) => {
    const d = ev.data;
    if (!d || typeof d !== "object") return;
    if (d.type === "kloewa-ia-context") {
      window.__workspaceContext = {
        context: d.context || "workspace",
        metadata: d.metadata || null
      };
    }
  });

  if (EM_IFRAME) {
    document.documentElement.classList.add("embedded");
    const st = document.createElement("style");
    st.textContent = `
      html.embedded body { background:#101626; }
      html.embedded .topbar { display:none; }
      html.embedded .side { display:none; }
      html.embedded .ia-wrap { height:100vh; }
    `;
    document.head.appendChild(st);
  }

  let prontoEnviado = false;
  function marcarPronto() {
    if (prontoEnviado) return;
    prontoEnviado = true;
    avisarPai("kloewa-ia-ready");
  }

  onAuthStateChanged(auth, (u) => {
    if (u) {
      marcarPronto();
      let tentativas = 0;
      const iv = setInterval(() => {
        tentativas++;
        if (tentativas > 10) { clearInterval(iv); return; }
        avisarPai("kloewa-ia-ready");
      }, 500);
    } else if (EM_IFRAME) {
      avisarPai("kloewa-ia-need-login");
    }
  });
})();
// Mostra a tela na hora que o módulo carrega, sem esperar o Firebase
// responder — se a checagem de login travar, a tela não fica vazia.
// Primeiro o cache local (lista, uso e sugestões); a API atualiza tudo
// em segundo plano. As mensagens não usam mais cache: vêm só do
// servidor (o cache brigava com o servidor e duplicava as mensagens).
(function aplicarCacheAbertura() {
  const c = lerCache();
  // Limpa o cache velho de mensagens, para nenhum dado duplicado dele
  // voltar a aparecer.
  if (c.chatsMsgs) { delete c.chatsMsgs; salvarCache(c); }
  if (Array.isArray(c.chats) && c.chats.length) { S.chats = c.chats; renderLista(); }
  if (typeof c.uso === "string" && c.uso) $("usageTxt").textContent = c.uso;
  if (Array.isArray(c.sugestoes) && c.sugestoes.length) S.sugestoes = c.sugestoes;
  const h = chatIdDaUrl();
  if (h) {
    S.chatId = h; S.carregandoChat = true; atualizarTopo();
  }
})();
renderMensagens();

// Sinaliza que o módulo carregou e os botões foram ligados.
window.__kloewaIAReady = true;
/* ============================================================
   🔧 NDC — modo trabalhador (Kloea Nexus)
   ------------------------------------------------------------
   Estas funções fazem DESTE navegador um trabalhador do Nexus:
   ele fica ouvindo o stream do backend e, quando chega uma
   tarefa, retransmite o pacote cifrado e devolve o resultado.

   O QUE O TRABALHADOR VÊ: só o pacote cifrado (bytes opacos).
   O prompt do dono NUNCA passa por aqui em texto puro — o
   pacote só é aberto no backend (relay), que tem a chave.
   A resposta da IA volta em texto puro por este navegador
   (decisão do dono: por enquanto pode passar assim).

   FLUXO:
   1. ndcIniciar({ authId }) ou ({ token }) -> POST /api/ndc/auth
      (o backend resolve a conta, exige opt-in ndcWorkers/{uid}
      com ativo:true e devolve uma sessão curta de 15 min)
   2. ndcConectarStream() -> GET /api/ndc/stream?sessao=... (SSE)
   3. Chega `event: tarefa` com { pacote } -> ndcRetransmitir()
      faz POST no pacote.destino (sempre /api/ndc/relay, nunca
      outra URL) com o pacote cifrado
   4. ndcEnviarResultado() -> POST /api/ndc/resultado com o
      retorno do relay; o Nexus entrega à tarefa do dono.

   NÃO inicia sozinho: só roda quando alguém chama ndcIniciar()
   (ex.: botão "Participar do NDC" no app). Sem trabalhador,
   o backend executa tudo localmente como antes.
   ============================================================ */
const NDC = {
  sessao: null,
  expiraEm: 0,
  es: null,
  ativo: false,
  tentativas: 0,
  timerReconexao: null,
  credencial: null // { authId?, token?, deviceId? } — só em memória, nunca salva em disco
};

const NDC_RELAY_URL = API + "/api/ndc/relay";

function ndcEstado() {
  return {
    ativo: NDC.ativo,
    conectado: !!NDC.es && NDC.es.readyState === 1,
    expiraEm: NDC.expiraEm || null
  };
}

async function ndcAutenticar({ authId, token, deviceId } = {}) {
  if (!authId && !token) throw new Error("Informe authId ou token para autenticar como trabalhador.");
  if (authId && token) throw new Error("Use apenas uma modalidade por chamada (authId ou token).");
  const r = await fetch(API + "/api/ndc/auth", {
    method: "POST",
    headers: JSON_H,
    body: JSON.stringify({ authId, token, deviceId: deviceId || ("web-" + (S.user?.uid || "anon").slice(0, 8)) })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ok === false) throw new Error(d.erro || "Erro " + r.status);
  NDC.sessao = d.sessao;
  NDC.expiraEm = Date.now() + (d.expiraEm || 15 * 60 * 1000);
  NDC.credencial = { authId, token, deviceId };
  return d;
}

function ndcConectarStream() {
  if (!NDC.sessao) throw new Error("Sem sessão de trabalhador. Chame ndcIniciar() primeiro.");
  if (NDC.es) { try { NDC.es.close(); } catch {} NDC.es = null; }
  const es = new EventSource(API + "/api/ndc/stream?sessao=" + encodeURIComponent(NDC.sessao));
  NDC.es = es;

  es.addEventListener("tarefa", async (ev) => {
    let pacote = null;
    try { pacote = JSON.parse(ev.data).pacote; } catch {}
    if (!pacote) return;
    const resultado = await ndcRetransmitir(pacote);
    await ndcEnviarResultado(pacote.pacoteId, resultado);
  });

  es.onerror = () => {
    if (!NDC.ativo) return;
    try { es.close(); } catch {}
    NDC.es = null;
    // Sessão expirada? tenta autenticar de novo com a mesma credencial.
    if (Date.now() > NDC.expiraEm - 60000 && NDC.credencial) {
      ndcAutenticar(NDC.credencial)
        .then(() => { NDC.tentativas = 0; ndcConectarStream(); })
        .catch(() => ndcAgendarReconexao());
      return;
    }
    ndcAgendarReconexao();
  };
}

function ndcAgendarReconexao() {
  if (!NDC.ativo) return;
  clearTimeout(NDC.timerReconexao);
  NDC.tentativas++;
  const espera = Math.min(3000 * NDC.tentativas, 30000);
  NDC.timerReconexao = setTimeout(() => {
    if (!NDC.ativo) return;
    try { ndcConectarStream(); } catch { ndcAgendarReconexao(); }
  }, espera);
}

async function ndcRetransmitir(pacote) {
  // Defesa em profundidade: o destino TEM que ser o relay interno.
  // Um pacote com outro destino nunca é retransmitido por aqui.
  if (!pacote || pacote.versao !== "ndcr1" || typeof pacote.pacoteId !== "string") {
    return { ok: false, erro: "Pacote inválido." };
  }
  if (pacote.destino !== NDC_RELAY_URL) {
    return { ok: false, erro: "Destino inválido." };
  }
  try {
    const r = await fetch(pacote.destino, {
      method: "POST",
      headers: JSON_H,
      body: JSON.stringify(pacote)
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) return { ok: false, erro: d.erro || ("Erro " + r.status) };
    return d; // { ok: true, texto, arquivos, modelo }
  } catch (e) {
    return { ok: false, erro: e && e.message ? e.message : "Falha de rede no relay." };
  }
}

async function ndcEnviarResultado(pacoteId, resultado) {
  if (!NDC.sessao) return false;
  try {
    const r = await fetch(API + "/api/ndc/resultado", {
      method: "POST",
      headers: { ...JSON_H, "Authorization": "Bearer " + NDC.sessao },
      body: JSON.stringify({ pacoteId, resultado })
    });
    return r.ok;
  } catch {
    return false;
  }
}

async function ndcIniciar({ authId, token, deviceId } = {}) {
  if (NDC.ativo) return true;
  await ndcAutenticar({ authId, token, deviceId });
  NDC.ativo = true;
  NDC.tentativas = 0;
  ndcConectarStream();
  console.log("[NDC] Modo trabalhador ativo. Ouvindo tarefas...");
  return true;
}

function ndcParar() {
  NDC.ativo = false;
  clearTimeout(NDC.timerReconexao);
  if (NDC.es) { try { NDC.es.close(); } catch {} NDC.es = null; }
  NDC.sessao = null;
  NDC.expiraEm = 0;
  NDC.credencial = null;
  console.log("[NDC] Modo trabalhador parado.");
}

// Atalho para testes e para o futuro botão "Participar do NDC":
