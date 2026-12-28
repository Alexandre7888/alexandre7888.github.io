// ============================================================
// Kloewa Code IA — CLI de terminal
// ============================================================
// O que é: conecta o seu computador ao Kloewa Code IA.
// A inteligência artificial manda comandos (print da tela, clique,
// escrever texto, rodar comando/build) e este CLI executa aqui.
//
// Como usar:
//   Windows:  clique duas vezes em start.cmd
//   Linux/Mac: ./start.sh   (primeira vez: chmod +x start.sh)
//   Ou direto: node cli.js
//
// Precisa de Node.js 18 ou mais novo (para o fetch embutido).
// Na primeira vez, ele instala as bibliotecas da pasta bibliotecas/
// e mostra a animação do mascote enquanto instala.
//
// Login: ele cria um authId no Worker, mostra o QR Code e o link
// da página de autenticação (a mesma do SDK: API/v3/continuar-conta).
// Você escaneia o QR ou clica no link, entra com o Google, e o
// CLI fica conectado. O token fica guardado em ~/.kloewa-code/.
//
// Depois de logado, ele fica perguntando ao Worker se há comandos
// pendentes e executa cada um, mandando o resultado de volta.
// Para sair: Ctrl+C.
//
// ------------------------------------------------------------
// BIBLIOTECAS (pasta bibliotecas/, instaladas com npm install)
// ------------------------------------------------------------
// - qrcode-terminal (0.12.0): mostra o QR Code dentro do terminal.
//   É JavaScript puro, não precisa compilar nada.
//   Uso: qrcode.generate('https://...').
//
// - screenshot-desktop (1.15.8): tira o print da tela.
//   É JavaScript puro, não precisa compilar nada. No Windows e no
//   Mac não precisa de mais nada. No Linux precisa do ImageMagick
//   (sudo apt install imagemagick).
//   Uso: const buf = await screenshot({ format: 'jpg' }).
//
// - robotjs (0.9.1): move o mouse, clica e escreve na tela.
//   A versão 0.9.1 já vem com os arquivos prontos (prebuilds) para
//   Windows, Mac e Linux (x64 e arm64), então na maioria das vezes
//   não precisa compilar nada. Se o arquivo pronto não baixar, ele
//   tenta compilar (aí precisa das ferramentas de compilação).
//   Uso: robot.moveMouse(x, y); robot.mouseClick(); robot.typeString('oi').
//
// - Por que NÃO o @nut-tree/nut-js? Ele era a primeira escolha
//   (arquivos prontos, sem compilar), mas ele NÃO está mais no
//   registro público do npm (dá 404): os arquivos prontos dele
//   passaram para um plano pago. Então não dá para instalar com
//   um simples "npm install". Por isso o robotjs.
//
// Se o robotjs não carregar (não instalou direito), o CLI NÃO
// trava: os comandos de clique e de escrever devolvem um erro
// claro para a IA, e o resto (print, rodar comando, login)
// continua funcionando.
// ============================================================

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { exec, spawn } = require('child_process');
const readline = require('readline');
const { createRequire } = require('module');

// ---------- URLs que já existem no Kloewa (do sdk.js) ----------
const WORKER = 'https://proud-flower-677b.braatzjunioralexandre5.workers.dev';
const PAGINA_LOGIN = 'https://kloewa.ooguy.com/API/v3/continuar-conta';
const REDIRECT_URL = 'https://kloewa.ooguy.com/';
const ESCOPO = 'workspace;ia';

// ---------- Caminhos de arquivos ----------
const PASTA_CLI = __dirname; // pasta onde está este cli.js (kloewa-code/)
const PASTA_BIB = path.join(PASTA_CLI, 'bibliotecas');
const PASTA_CASA = path.join(os.homedir(), '.kloewa-code');
const ARQ_SESSAO = path.join(PASTA_CASA, 'sessao.json'); // authId + assinatura + refresh
const ARQ_CONFIG = path.join(PASTA_CASA, 'config.json'); // appToken
const ARQ_CONFIG_LOCAL = path.join(PASTA_CLI, 'kloewa-code.json'); // appToken (opcional, junto do CLI)

// De quanto em quanto tempo pergunta se há comandos (em milissegundos)
const INTERVALO_COMANDOS = 5000;
// Tempo máximo de um comando "run" (build pode demorar): 2 minutos
const TEMPO_MAX_RUN = 120000;

// ---------- Carrega as bibliotecas da pasta bibliotecas/ ----------
// O require normal procura node_modules subindo as pastas; aqui as
// bibliotecas ficam em bibliotecas/node_modules, então criamos um
// require apontado para lá.
const requireBib = createRequire(path.join(PASTA_BIB, 'package.json'));

let qrcode = null; // QR Code no terminal (obrigatório para o login)
let screenshot = null; // print da tela (obrigatório para o comando screenshot)
let robot = null; // mouse + teclado (opcional: se falhar, click/type devolvem erro)

try { qrcode = requireBib('qrcode-terminal'); }
catch (e) { console.log('Aviso: qrcode-terminal não carregou. Rode o start.cmd / start.sh de novo.'); }

try { screenshot = requireBib('screenshot-desktop'); }
catch (e) { console.log('Aviso: screenshot-desktop não carregou. O comando de print não vai funcionar.'); }

try { robot = requireBib('robotjs'); }
catch (e) {
  // Não trava o CLI: só os comandos de clique e de escrever ficam indisponíveis.
  console.log('Aviso: robotjs não carregou. Clique e escrever não vão funcionar até ele instalar direito.');
}

// A animação do mascote (o bichinho azul que pula)
const animacao = require('./animacao.js');

// ---------- Pequenos ajudantes ----------

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function pergunta(texto) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(texto, (resposta) => { rl.close(); resolve(resposta.trim()); });
  });
}

function lerJson(caminho) {
  try {
    const txt = fs.readFileSync(caminho, 'utf8');
    return JSON.parse(txt);
  } catch { return null; }
}

function salvarJson(caminho, obj) {
  fs.mkdirSync(path.dirname(caminho), { recursive: true });
  fs.writeFileSync(caminho, JSON.stringify(obj, null, 2), 'utf8');
}

function apagarArquivo(caminho) {
  try { fs.unlinkSync(caminho); } catch {}
}

// Chama o Worker e devolve o JSON. Se não for JSON, devolve o texto.
async function chamarWorker(caminho, opcoes) {
  const r = await fetch(WORKER + caminho, opcoes);
  const txt = await r.text();
  let corpo;
  try { corpo = JSON.parse(txt); } catch { corpo = txt; }
  return { status: r.status, corpo };
}

// Assinatura HMAC-SHA256, igual ao SDK (sdk.js, _assinatura):
// a chave é a assinatura da sessão (ou o appToken, se não houver),
// a mensagem é "ação|id|segundos" (ou só "id|segundos" sem ação).
function assinaturaHmac(chave, acao, id) {
  if (!chave) return null;
  const ts = Math.floor(Date.now() / 1000);
  const msg = acao ? `${acao}|${id}|${ts}` : `${id}|${ts}`;
  const sig = crypto.createHmac('sha256', chave).update(msg).digest('hex');
  return { ts, sig };
}

// ---------- Configuração: o token do aplicativo ----------
// O token do aplicativo (appToken) é o que identifica o Kloewa Code IA
// no Kloewa. Ele é criado no painel de desenvolvedor do Kloewa
// (criador de tokens) e tem que autorizar o domínio kloewa.ooguy.com.
// Ordem: variável de ambiente > arquivo junto do CLI > arquivo na pasta
// do usuário. Se não tiver em nenhum lugar, pergunta e salva.
async function lerAppToken() {
  if (process.env.KLOEWA_APP_TOKEN) return process.env.KLOEWA_APP_TOKEN.trim();
  const local = lerJson(ARQ_CONFIG_LOCAL);
  if (local && local.appToken) return String(local.appToken).trim();
  const casa = lerJson(ARQ_CONFIG);
  if (casa && casa.appToken) return String(casa.appToken).trim();

  console.log('');
  console.log('Falta o token do aplicativo (appToken) do Kloewa Code IA.');
  console.log('Crie um no painel de desenvolvedor do Kloewa (criador de tokens).');
  console.log('Ele precisa autorizar o domínio kloewa.ooguy.com.');
  const token = await pergunta('Cole o token do aplicativo aqui: ');
  if (!token) throw new Error('Sem o token do aplicativo não dá para entrar.');
  salvarJson(ARQ_CONFIG, { appToken: token });
  console.log('Token guardado em ' + ARQ_CONFIG);
  return token;
}

// ---------- Sessão (authId + assinatura + refresh) ----------

function lerSessao() {
  const s = lerJson(ARQ_SESSAO);
  if (!s || !s.authId) return null;
  return s;
}

function salvarSessao(sessao) {
  salvarJson(ARQ_SESSAO, sessao);
}

// ---------- Instalar as bibliotecas (primeira vez) ----------
// Roda "npm install" dentro da pasta bibliotecas/ e mostra o mascote
// pulando enquanto instala. Se já estiver instalado, não faz nada.
async function garantirBibliotecas() {
  const nodeModules = path.join(PASTA_BIB, 'node_modules');
  if (fs.existsSync(path.join(nodeModules, 'qrcode-terminal')) &&
      fs.existsSync(path.join(nodeModules, 'screenshot-desktop')) &&
      fs.existsSync(path.join(nodeModules, 'robotjs'))) {
    return; // já instalado
  }

  console.log('Instalando as bibliotecas do Kloewa Code IA...');
  console.log('(só na primeira vez; o mascote vai pular enquanto instala)');
  const parar = animacao.iniciar();

  const ok = await new Promise((resolve) => {
    // npm install dentro da pasta bibliotecas/
    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const p = spawn(npm, ['install', '--no-audit', '--no-fund'], { cwd: PASTA_BIB, stdio: 'pipe' });
    let saida = '';
    p.stdout.on('data', (d) => { saida += d.toString(); });
    p.stderr.on('data', (d) => { saida += d.toString(); });
    p.on('error', () => resolve({ ok: false, saida: 'Não consegui rodar o npm. Instale o Node.js e tente de novo.' }));
    p.on('close', (codigo) => resolve({ ok: codigo === 0, saida }));
  });

  parar(); // para o mascote e restaura o terminal

  if (!ok.ok) {
    console.log('Não consegui instalar as bibliotecas:');
    console.log(ok.saida.slice(-2000));
    console.log('');
    console.log('Tente rodar na mão, dentro da pasta bibliotecas/:');
    console.log('  npm install');
    throw new Error('Falha ao instalar as bibliotecas.');
  }
  console.log('Bibliotecas instaladas.');
}

// ---------- Autenticação (igual ao SDK: sdk.js) ----------

// Cria um authId vazio no Worker (GET /CreateAuthId).
// O authId nasce sem assinatura e sem validade; elas nascem na
// confirmação, quando você entra com o Google na página.
async function criarAuthId() {
  const q = new URLSearchParams({ scope: ESCOPO });
  const { status, corpo } = await chamarWorker('/CreateAuthId?' + q.toString());
  if (status !== 200 || !corpo || !corpo.ok || !corpo.authId) {
    throw new Error('Não consegui criar o código de login: ' + JSON.stringify(corpo));
  }
  return corpo.authId;
}

// Monta a URL da página de autenticação (a mesma do SDK, openPopup):
// https://kloewa.ooguy.com/API/v3/continuar-conta?token=...&authid=...&redirecturl=...&scope=...
function montarUrlLogin(appToken, authId) {
  const q = new URLSearchParams({
    token: appToken,
    authid: authId,
    redirecturl: REDIRECT_URL,
    scope: ESCOPO
  });
  return PAGINA_LOGIN + '?' + q.toString();
}

// Espera a confirmação no SSE do Worker (GET /LoginAuthId?id=...),
// igual ao SDK (listenSSE). Devolve os dados da confirmação
// (assinatura, refreshId, validoDe, validoAte) ou lança erro.
async function esperarConfirmacao(authId) {
  const r = await fetch(WORKER + '/LoginAuthId?id=' + encodeURIComponent(authId));
  if (!r.ok || !r.body) throw new Error('Não consegui ouvir a confirmação do login.');

  const leitor = r.body.getReader();
  const decodificador = new TextDecoder();
  let resto = '';

  // Lê o SSE pedacinho por pedacinho e procura o evento "status"
  // com data {"status":"confirmed", ...}.
  while (true) {
    const { done, value } = await leitor.read();
    if (done) throw new Error('A conexão da confirmação fechou antes de você entrar.');
    resto += decodificador.decode(value, { stream: true });

    // Cada evento do SSE termina com uma linha vazia (\n\n).
    let corte;
    while ((corte = resto.indexOf('\n\n')) !== -1) {
      const bloco = resto.slice(0, corte);
      resto = resto.slice(corte + 2);
      let evento = 'message';
      let dados = '';
      for (const linha of bloco.split('\n')) {
        if (linha.startsWith('event:')) evento = linha.slice(6).trim();
        if (linha.startsWith('data:')) dados += linha.slice(5).trim();
      }
      if (evento !== 'status' || !dados) continue;
      let d;
      try { d = JSON.parse(dados); } catch { continue; }
      if (d.status === 'confirmed') {
        try { await leitor.cancel(); } catch {}
        return d;
      }
      if (d.status === 'not_found') throw new Error('Código de login não encontrado. Comece de novo.');
      // "pending": continua esperando.
    }
  }
}

// Busca o perfil com o authId + assinatura (igual ao SDK, _perfil):
// GET /GetProfileByAuthId?authId=...&ts=...&sig=...&token=...
async function buscarPerfil(appToken, sessao) {
  const chave = sessao.assinatura || appToken;
  const a = assinaturaHmac(chave, '', sessao.authId);
  if (!a) return null;
  const q = new URLSearchParams({
    authId: sessao.authId,
    ts: String(a.ts),
    sig: a.sig,
    token: appToken
  });
  const { status, corpo } = await chamarWorker('/GetProfileByAuthId?' + q.toString());
  if (status !== 200 || !corpo || !corpo.ok) return null;
  return corpo;
}

// Renova a sessão com o refreshId (igual ao SDK, refreshAuth):
// GET /RefreshAuthId?authId=...&refreshId=...&token=...&ts=...&sig=...
async function renovarSessao(appToken, sessao) {
  if (!sessao.refreshId) throw new Error('Sem refresh para renovar.');
  const chave = sessao.assinatura || appToken;
  const a = assinaturaHmac(chave, 'refresh', sessao.refreshId);
  const q = new URLSearchParams({
    authId: sessao.authId,
    refreshId: sessao.refreshId,
    token: appToken
  });
  if (a) { q.set('ts', String(a.ts)); q.set('sig', a.sig); }
  const { status, corpo } = await chamarWorker('/RefreshAuthId?' + q.toString());
  if (status !== 200 || !corpo || !corpo.ok) throw new Error('Não consegui renovar a sessão.');
  const nova = {
    authId: corpo.authId,
    assinatura: corpo.assinatura || sessao.assinatura || null,
    refreshId: corpo.refreshId || sessao.refreshId,
    validoDe: corpo.validoDe || null,
    validoAte: corpo.validoAte || null,
    refreshExpiraEm: corpo.refreshExpiraEm || sessao.refreshExpiraEm || null,
    scopes: corpo.scopes || sessao.scopes || null
  };
  salvarSessao(nova);
  return nova;
}

// Verifica se a sessão guardada ainda vale (GET /StatusAuthId).
async function statusSessao(appToken, sessao) {
  const q = new URLSearchParams({ id: sessao.authId, token: appToken });
  const { status, corpo } = await chamarWorker('/StatusAuthId?' + q.toString());
  if (status !== 200 || !corpo) return 'desconhecido';
  return corpo.status || 'desconhecido';
}

// Faz o login completo pelo terminal: cria o authId, mostra o QR Code
// e o link, espera você entrar com o Google e guarda a sessão.
async function fazerLogin(appToken) {
  console.log('');
  console.log('--- Entrar no Kloewa ---');
  const authId = await criarAuthId();
  const url = montarUrlLogin(appToken, authId);

  console.log('');
  console.log('Escaneie o QR Code com o celular, ou clique no link:');
  console.log('');
  if (qrcode) {
    // QR Code dentro do terminal (qrcode-terminal).
    qrcode.generate(url, { small: true });
  } else {
    console.log('(o QR Code não apareceu porque o qrcode-terminal não carregou)');
  }
  console.log('');
  // O link destacado (o terminal deixa clicável). No Android (Termux)
  // ou no Windows é só tocar/clicar nele que abre a página.
  console.log('\x1b[1m\x1b[36m' + url + '\x1b[0m');
  console.log('');
  console.log('Entre com o Google na página. Assim que confirmar, eu continuo sozinho.');
  console.log('Esperando você entrar... (Ctrl+C para cancelar)');

  const confirmado = await esperarConfirmacao(authId);
  const sessao = {
    authId,
    assinatura: confirmado.assinatura || null,
    refreshId: confirmado.refreshId || null,
    validoDe: confirmado.validoDe || null,
    validoAte: confirmado.validoAte || null,
    refreshExpiraEm: confirmado.refreshExpiraEm || null,
    scopes: confirmado.scopes || null
  };
  salvarSessao(sessao);

  const perfil = await buscarPerfil(appToken, sessao);
  if (perfil) {
    const nome = (perfil.conta && (perfil.conta.nome || perfil.conta.name)) ||
                 (perfil.perfil && (perfil.perfil.nome || perfil.perfil.name)) ||
                 perfil.nome || perfil.name || 'você';
    console.log('');
    console.log('Conectado como ' + nome + '.');
  } else {
    console.log('');
    console.log('Conectado.');
  }
  return sessao;
}

// Garante uma sessão válida: usa a guardada, renova se expirou,
// ou faz o login do zero se não tiver nenhuma.
async function garantirSessao(appToken) {
  let sessao = lerSessao();
  if (!sessao) return fazerLogin(appToken);

  const st = await statusSessao(appToken, sessao).catch(() => 'desconhecido');
  if (st === 'confirmed') return sessao;
  if (st === 'expirado' && sessao.refreshId) {
    try {
      console.log('Sessão expirada. Renovando...');
      return await renovarSessao(appToken, sessao);
    } catch (e) {
      console.log('Não consegui renovar. Vou pedir para entrar de novo.');
    }
  }
  if (st === 'revogado' || st === 'not_found') {
    apagarArquivo(ARQ_SESSAO);
    return fazerLogin(appToken);
  }
  // "pending", "aguardando" ou desconhecido: tenta renovar, senão login.
  if (sessao.refreshId) {
    try { return await renovarSessao(appToken, sessao); } catch {}
  }
  return fazerLogin(appToken);
}

// ---------- Executar os comandos que a IA manda ----------

// Tira um print da tela e devolve em base64 (JPEG, menor para enviar).
async function executarScreenshot() {
  if (!screenshot) {
    return { ok: false, mensagem: 'screenshot-desktop não carregou. Rode o start.cmd / start.sh de novo.' };
  }
  try {
    const buf = await screenshot({ format: 'jpg' });
    return { ok: true, imagemBase64: buf.toString('base64'), mensagem: 'Print tirado.' };
  } catch (e) {
    return { ok: false, mensagem: 'Não consegui tirar o print: ' + (e && e.message ? e.message : e) };
  }
}

// Move o mouse e clica em (x, y).
function executarClick(cmd) {
  if (!robot) {
    return { ok: false, mensagem: 'robotjs não carregou. Clique indisponível até ele instalar direito.' };
  }
  const x = Number(cmd.x), y = Number(cmd.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { ok: false, mensagem: 'Clique sem posição (x, y) válida.' };
  }
  try {
    robot.moveMouse(Math.round(x), Math.round(y));
    robot.mouseClick();
    return { ok: true, mensagem: 'Clique em (' + Math.round(x) + ', ' + Math.round(y) + ').' };
  } catch (e) {
    return { ok: false, mensagem: 'Não consegui clicar: ' + (e && e.message ? e.message : e) };
  }
}

// Escreve um texto (como se estivesse digitando no teclado).
function executarType(cmd) {
  if (!robot) {
    return { ok: false, mensagem: 'robotjs não carregou. Escrever indisponível até ele instalar direito.' };
  }
  const texto = String(cmd.texto || '');
  if (!texto) return { ok: false, mensagem: 'Nada para escrever (texto vazio).' };
  try {
    robot.typeString(texto);
    return { ok: true, mensagem: 'Texto digitado (' + texto.length + ' caracteres).' };
  } catch (e) {
    return { ok: false, mensagem: 'Não consegui escrever: ' + (e && e.message ? e.message : e) };
  }
}

// Roda um comando no terminal (ex.: build do aplicativo).
// Roda na pasta onde o CLI foi aberto. Devolve a saída (limitada).
function executarRun(cmd) {
  const comando = String(cmd.comando || '').trim();
  if (!comando) return Promise.resolve({ ok: false, mensagem: 'Comando vazio.' });
  return new Promise((resolve) => {
    exec(comando, { timeout: TEMPO_MAX_RUN, maxBuffer: 1024 * 1024, windowsHide: true }, (erro, stdout, stderr) => {
      const saida = ((stdout || '') + (stderr || '')).trim();
      // Limita o tamanho para não mandar um texto gigante ao Worker.
      const texto = saida.length > 4000 ? saida.slice(0, 4000) + '\n... (saída cortada)' : saida;
      if (erro) {
        resolve({ ok: false, mensagem: 'Comando falhou (código ' + (erro.code || '?') + '):\n' + (texto || erro.message) });
      } else {
        resolve({ ok: true, mensagem: texto || '(sem saída)' });
      }
    });
  });
}

// Executa um comando pelo tipo e devolve o resultado.
async function executarComando(cmd) {
  switch (cmd.tipo) {
    case 'screenshot': return executarScreenshot();
    case 'click': return executarClick(cmd);
    case 'type': return executarType(cmd);
    case 'run': return executarRun(cmd);
    default: return { ok: false, mensagem: 'Tipo de comando desconhecido: ' + cmd.tipo };
  }
}

// ---------- Falar com o Worker (comandos da IA) ----------

// Busca os comandos pendentes (GET /api/code/comandos).
// O authId vai no Bearer e a assinatura HMAC (authId|ts, igual ao SDK)
// vai nos headers — o authId sozinho não basta no Worker.
async function buscarComandos(sessao) {
  const chave = sessao.assinatura || appToken;
  const a = assinaturaHmac(chave, '', sessao.authId);
  const { status, corpo } = await chamarWorker('/api/code/comandos', {
    headers: { 'Authorization': 'Bearer ' + sessao.authId, 'X-Kloewa-Ts': String(a.ts), 'X-Kloewa-Sig': a.sig }
  });
  if (status === 401 || status === 403) throw new Error('nao-autorizado');
  if (status !== 200 || !corpo) return [];
  // O Worker pode devolver a lista direto ou dentro de { comandos: [...] }.
  if (Array.isArray(corpo)) return corpo;
  if (Array.isArray(corpo.comandos)) return corpo.comandos;
  return [];
}

// Manda o resultado de um comando (POST /api/code/comandos/<id>/resultado).
// Mesma assinatura HMAC do buscarComandos (authId|ts).
async function enviarResultado(sessao, id, resultado) {
  const corpo = { ok: !!resultado.ok };
  if (resultado.imagemBase64) corpo.imagemBase64 = resultado.imagemBase64;
  if (resultado.mensagem) corpo.mensagem = resultado.mensagem;
  const chave = sessao.assinatura || appToken;
  const a = assinaturaHmac(chave, '', sessao.authId);
  const { status } = await chamarWorker('/api/code/comandos/' + encodeURIComponent(id) + '/resultado', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + sessao.authId, 'X-Kloewa-Ts': String(a.ts), 'X-Kloewa-Sig': a.sig, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo)
  });
  return status === 200;
}

// ---------- Loop principal ----------

async function main() {
  console.log('==============================================');
  console.log('  Kloewa Code IA — terminal');
  console.log('==============================================');
  console.log('');

  // Node 18+ (precisa do fetch embutido).
  const versaoNode = Number((process.versions.node || '0').split('.')[0]);
  if (versaoNode < 18) {
    console.log('Precisa do Node.js 18 ou mais novo. O seu é ' + process.versions.node + '.');
    console.log('Baixe em https://nodejs.org e rode de novo.');
    process.exit(1);
  }

  // 1) Bibliotecas (primeira vez instala e mostra o mascote).
  await garantirBibliotecas();

  // Recarrega as bibliotecas depois de instalar (se estavam faltando).
  if (!qrcode) { try { qrcode = requireBib('qrcode-terminal'); } catch {} }
  if (!screenshot) { try { screenshot = requireBib('screenshot-desktop'); } catch {} }
  if (!robot) { try { robot = requireBib('robotjs'); } catch {} }

  // 2) Token do aplicativo + login (ou sessão guardada).
  const appToken = await lerAppToken();
  let sessao = await garantirSessao(appToken);

  // 3) Fica conectado: pergunta de tempos em tempos se há comandos.
  console.log('');
  console.log('Conectado. Aguardando comandos da IA...');
  console.log('Deixe esta janela aberta. Ctrl+C para sair.');
  console.log('');

  let rodando = true;
  process.on('SIGINT', () => {
    console.log('');
    console.log('Saindo. Até mais!');
    rodando = false;
    process.exit(0);
  });

  while (rodando) {
    try {
      const comandos = await buscarComandos(sessao);
      for (const cmd of comandos) {
        if (!cmd || !cmd.id || !cmd.tipo) continue;
        console.log('[' + new Date().toLocaleTimeString() + '] Comando: ' + cmd.tipo +
          (cmd.tipo === 'click' ? ' (' + cmd.x + ', ' + cmd.y + ')' : '') +
          (cmd.tipo === 'run' ? ' "' + String(cmd.comando || '').slice(0, 60) + '"' : ''));
        const resultado = await executarComando(cmd);
        const enviado = await enviarResultado(sessao, cmd.id, resultado);
        console.log('  -> ' + (resultado.ok ? 'feito' : 'falhou') +
          (enviado ? '' : ' (não consegui avisar o Worker)') +
          (resultado.mensagem && cmd.tipo !== 'screenshot' ? ': ' + String(resultado.mensagem).split('\n')[0].slice(0, 120) : ''));
      }
    } catch (e) {
      if (e && e.message === 'nao-autorizado') {
        // O token não vale mais: tenta renovar, senão pede login de novo.
        console.log('Sessão inválida. Tentando renovar...');
        try {
          sessao = await renovarSessao(appToken, sessao);
          console.log('Sessão renovada.');
        } catch {
          console.log('Preciso que você entre de novo.');
          apagarArquivo(ARQ_SESSAO);
          sessao = await fazerLogin(appToken);
          console.log('Conectado de novo. Aguardando comandos...');
        }
      } else {
        console.log('Falha ao buscar comandos: ' + (e && e.message ? e.message : e) + ' (tentando de novo em ' + (INTERVALO_COMANDOS / 1000) + 's)');
      }
    }
    await sleep(INTERVALO_COMANDOS);
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.log('');
    console.log('Erro: ' + (e && e.message ? e.message : e));
    process.exit(1);
  });
}

// Exporta as funções puras para teste (node teste-cli.js).
// Quando roda direto (node cli.js), o main() acima é que roda.
module.exports = { montarUrlLogin, assinaturaHmac, esperarConfirmacao, WORKER, PAGINA_LOGIN, ESCOPO };
