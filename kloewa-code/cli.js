// Kloewa Code IA: CLI de terminal. Uso: kloewa [--auto] [--fundo]  (ou node cli.js [--auto] [--fundo])
// Digite /ajuda para ver os comandos.

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { exec, execSync, spawn } = require('child_process');
const crypto = require('crypto');
const { createRequire } = require('module');
const readline = require('readline');

const WORKER = 'https://proud-flower-677b.braatzjunioralexandre5.workers.dev';
const PAGINA_CONTA = 'https://kloewa.ooguy.com/account/';
const FIREBASE_API_KEY = 'AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo';

const PASTA_CLI = __dirname;
const PASTA_BIB = path.join(PASTA_CLI, 'bibliotecas');
const PASTA_CASA = path.join(os.homedir(), '.kloewa-code');
const ARQ_SESSAO = path.join(PASTA_CASA, 'sessao.json');

// Versão do programa (vem do package.json; /versao mostra ela).
let VERSAO = '1.3.2';
try { VERSAO = JSON.parse(fs.readFileSync(path.join(PASTA_CLI, 'package.json'), 'utf8')).version || VERSAO; } catch {}

const INTERVALO_COMANDOS = 5000;
const TEMPO_MAX_RUN = 30 * 60 * 1000;

// --auto: roda sem perguntar nada (pula o menu e as permissões de rodar comando).
let AUTO = process.argv.includes('--auto');
// --fundo: fica rodando mesmo com o terminal fechado, só ouvindo os
// comandos da IA (print, clique, escrever, rodar comando).
let EM_SEGUNDO_PLANO = process.argv.includes('--fundo-daemon');
const ARQ_PID_FUNDO = path.join(PASTA_CASA, 'fundo.pid');
const ARQ_LOG_FUNDO = path.join(PASTA_CASA, 'fundo.log');
function pidFundo() {
  try {
    const pid = Number(fs.readFileSync(ARQ_PID_FUNDO, 'utf8').trim());
    if (!pid) return 0;
    process.kill(pid, 0); // só testa se o processo existe
    return pid;
  } catch {
    // Processo morto ou arquivo inválido: limpa o resto.
    try { fs.unlinkSync(ARQ_PID_FUNDO); } catch {}
    return 0;
  }
}
function fundoVivo() { return pidFundo() > 0; }
function pararFundo() {
  const pid = pidFundo();
  if (!pid) { console.log('Não está rodando em segundo plano.'); return; }
  try { process.kill(pid, 'SIGTERM'); } catch {}
  try { fs.unlinkSync(ARQ_PID_FUNDO); } catch {}
  soltarAcordado();
  console.log('Parei o programa em segundo plano.');
}

// ---------- Trava de vigília (Termux/Android) ----------
// No Android, quando o usuário sai do Termux (vai para o navegador), o
// sistema suspende o processo e o socket da rede cai — depois de 90s sem
// batimento, a IA não acha mais o terminal. O termux-wake-lock segura a
// CPU acordada para o programa continuar ouvindo mesmo com o Termux em
// segundo plano. Só existe no Termux; fora dele o comando falha e é
// ignorado em silêncio. Solta com termux-wake-unlock ao parar/sair.
let wakeLockSegurado = false;
function segurarAcordado() {
  if (wakeLockSegurado) return;
  try { execSync('termux-wake-lock', { stdio: 'ignore', timeout: 5000 }); wakeLockSegurado = true; } catch {}
}
function soltarAcordado() {
  // Solta mesmo sem a flag: o --parar roda num processo separado do
  // daemon que segurou a trava.
  try { execSync('termux-wake-unlock', { stdio: 'ignore', timeout: 5000 }); } catch {}
  wakeLockSegurado = false;
}

const requireBib = createRequire(path.join(PASTA_BIB, 'package.json'));

let qrcode = null;
let screenshot = null;
let robot = null;

try { qrcode = requireBib('qrcode-terminal'); }
catch (e) { console.log('O QR Code não apareceu. Rode o start.cmd / start.sh de novo.'); }

try { screenshot = requireBib('screenshot-desktop'); }
catch (e) { console.log('O print da tela não vai funcionar agora.'); }

try { robot = requireBib('robotjs'); }
catch (e) {
  console.log('Clicar e escrever na tela não vão funcionar agora.');
}

const COM_COR = !!process.stdout.isTTY && !process.env.NO_COLOR;
const cor = (codigo) => (t) => COM_COR ? '\x1b[' + codigo + 'm' + t + '\x1b[0m' : String(t);
const c = {
  forte: cor('1'), fraco: cor('2'),
  azul: cor('38;5;39'), ciano: cor('38;5;51'), roxo: cor('38;5;141'), rosa: cor('38;5;213'),
  verde: cor('38;5;84'), amarelo: cor('38;5;221'), vermelho: cor('38;5;203'), cinza: cor('38;5;245')
};
const ok = (t) => console.log(c.verde('✔ ') + t);
const aviso = (t) => console.log(c.amarelo('▲ ') + t);
const erro = (t) => console.log(c.vermelho('✖ ') + t);

function banner() {
  const arte = [
    '█  █ █    ████ █████ █   █  ████ ',
    '█ █  █    █  █ █     █   █  █  █ ',
    '██   █    █  █ ████  █ █ █  ████ ',
    '█ █  █    █  █ █     ██ ██  █  █ ',
    '█  █ ████ ████ █████ █   █  █  █ '
  ];
  const tons = [51, 45, 39, 105, 141];
  console.log('');
  arte.forEach((l, i) => console.log('  ' + cor('38;5;' + tons[i])(l)));
  console.log('  ' + c.forte('Code IA') + c.cinza(' · terminal'));
  console.log('');
}

function girador(texto) {
  if (!process.stdout.isTTY) return { texto() {}, parar() {} };
  const q = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
  const inicio = Date.now();
  let i = 0, t = texto;
  const id = setInterval(() => {
    process.stdout.write('\r\x1b[2K' + c.roxo(q[i++ % q.length]) + ' ' + t.replace(/\s+/g, ' ').slice(0, Math.max(10, (process.stdout.columns || 80) - 12)) +
      c.cinza(' (' + Math.round((Date.now() - inicio) / 1000) + 's)'));
  }, 100);
  return {
    texto(n) { t = String(n); },
    parar() { clearInterval(id); process.stdout.write('\r\x1b[2K'); }
  };
}

const animacao = require('./animacao.js');

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function pergunta(texto) {
  if (!process.stdin.isTTY) return Promise.resolve('');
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
  fs.writeFileSync(caminho, JSON.stringify(obj, null, 2), { encoding: 'utf8', mode: 0o600 });
  try { fs.chmodSync(caminho, 0o600); } catch {}
}

function apagarArquivo(caminho) {
  try { fs.unlinkSync(caminho); } catch {}
}

async function chamarWorker(caminho, opcoes) {
  const r = await fetch(WORKER + caminho, opcoes);
  const txt = await r.text();
  let corpo;
  try { corpo = JSON.parse(txt); } catch { corpo = txt; }
  return { status: r.status, corpo };
}

function lerSessao() {
  const s = lerJson(ARQ_SESSAO);
  if (!s || !s.refreshToken) return null;
  return s;
}

function salvarSessao(sessao) {
  salvarJson(ARQ_SESSAO, sessao);
}

async function garantirBibliotecas() {
  const nodeModules = path.join(PASTA_BIB, 'node_modules');
  if (fs.existsSync(path.join(nodeModules, 'qrcode-terminal')) &&
      fs.existsSync(path.join(nodeModules, 'screenshot-desktop')) &&
      fs.existsSync(path.join(nodeModules, 'robotjs'))) {
    return;
  }

  console.log('Instalando o Kloewa Code IA...');
  console.log('(só na primeira vez; o mascote vai pular enquanto instala)');
  const parar = animacao.iniciar();

  const ok = await new Promise((resolve) => {
    const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const p = spawn(npm, ['install', '--no-audit', '--no-fund'], { cwd: PASTA_BIB, stdio: 'pipe', shell: process.platform === 'win32' });
    let saida = '';
    p.stdout.on('data', (d) => { saida += d.toString(); });
    p.stderr.on('data', (d) => { saida += d.toString(); });
    p.on('error', () => resolve({ ok: false, saida: 'Não consegui rodar o npm. Instale o Node.js e tente de novo.' }));
    p.on('close', (codigo) => resolve({ ok: codigo === 0, saida }));
  });

  parar();

  if (!ok.ok) {
    console.log('Não consegui instalar. Tente rodar o start.cmd / start.sh de novo.');
    throw new Error('Falha ao instalar.');
  }
  console.log('Pronto.');
}

async function trocarCustomToken(customToken) {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=' + FIREBASE_API_KEY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: customToken, returnSecureToken: true })
  });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || !d.idToken || !d.refreshToken) throw new Error('Não consegui entrar com o código do celular.');
  return {
    idToken: d.idToken,
    refreshToken: d.refreshToken,
    expiraEm: Date.now() + (Number(d.expiresIn || 3600) * 1000),
    uid: d.localId || null
  };
}

async function renovarToken(sessao) {
  const r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + FIREBASE_API_KEY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: sessao.refreshToken }).toString()
  });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || !d.id_token) throw new Error('Não consegui renovar o login.');
  const nova = {
    idToken: d.id_token,
    refreshToken: d.refresh_token || sessao.refreshToken,
    expiraEm: Date.now() + (Number(d.expires_in || 3600) * 1000),
    uid: sessao.uid || null
  };
  salvarSessao(nova);
  return nova;
}

async function tokenValido(sessao) {
  if (!sessao || !sessao.idToken) throw new Error('Sem login.');
  if (sessao.expiraEm && sessao.expiraEm - Date.now() > 60000) return sessao.idToken;
  const nova = await renovarToken(sessao);
  sessao.idToken = nova.idToken;
  sessao.refreshToken = nova.refreshToken;
  sessao.expiraEm = nova.expiraEm;
  sessao.uid = nova.uid;
  return nova.idToken;
}

async function fazerLogin() {
  console.log('');
  console.log(c.forte(c.roxo('◆ Entrar no Kloewa')));

  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    const r = await fetch(WORKER + '/api/generate-id-authentication');
    if (!r.ok || !r.body) throw new Error('Não consegui gerar o código de login.');
    const leitor = r.body.getReader();
    const decodificador = new TextDecoder();
    let resto = '';
    let urlQr = null;
    let customToken = null;

    try {
      while (true) {
        const { done, value } = await leitor.read();
        if (done) throw new Error('A conexão do login fechou antes de você entrar.');
        resto += decodificador.decode(value, { stream: true });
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
          if (!dados) continue;
          let d;
          try { d = JSON.parse(dados); } catch { continue; }
          if (evento === 'id_gerado' && d.authId) {
            urlQr = PAGINA_CONTA + '?id=' + encodeURIComponent(d.authId);
            console.log('');
            console.log('Escaneie o QR Code com o celular, ou clique no link:');
            console.log('');
            if (qrcode) qrcode.generate(urlQr, { small: true });
            else console.log('(o QR Code não apareceu — use o link abaixo)');
            console.log('');
            console.log(c.forte(c.ciano(urlQr)));
            console.log('');
            console.log('Entre com o Google na página. Assim que confirmar, eu continuo sozinho.');
            console.log('Esperando você entrar... (Ctrl+C para cancelar)');
          }
          if (evento === 'sucesso' && d.customToken) {
            try { await leitor.cancel(); } catch {}
            customToken = d.customToken;
          }
          if (evento === 'erro') throw new Error(d.mensagem || 'Tempo esgotado.');
        }
        if (customToken) break;
      }
    } catch (e) {
      try { await leitor.cancel(); } catch {}
      if (tentativa < 3) {
        console.log('');
        console.log('O código venceu. Gerando outro...');
        continue;
      }
      throw e;
    }

    if (customToken) {
      console.log('Entrando...');
      const sessao = await trocarCustomToken(customToken);
      salvarSessao(sessao);
      console.log('');
      console.log('Conectado.');
      return sessao;
    }
  }
  throw new Error('Não consegui entrar. Rode de novo.');
}

async function garantirSessao() {
  const sessao = lerSessao();
  if (!sessao) return fazerLogin();
  try {
    await tokenValido(sessao);
    return sessao;
  } catch (e) {
    console.log('Não consegui renovar. Vou pedir para entrar de novo.');
    apagarArquivo(ARQ_SESSAO);
    return fazerLogin();
  }
}

async function executarScreenshot() {
  if (!screenshot) {
    return { ok: false, mensagem: 'screenshot-desktop não carregou. Rode o start.cmd / start.sh de novo.' };
  }
  try {
    const buf = await screenshot({ format: 'jpg' });
    const imagemBase64 = buf.toString('base64');
    if (imagemBase64.length > 2 * 1024 * 1024) {
      return { ok: false, mensagem: 'O print ficou maior que 2 MB. Diminua a resolução da tela e tente de novo.' };
    }
    return { ok: true, imagemBase64, mensagem: 'Print tirado.' };
  } catch (e) {
    return { ok: false, mensagem: 'Não consegui tirar o print: ' + (e && e.message ? e.message : e) };
  }
}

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

function executarTecla(cmd) {
  if (!robot) {
    return { ok: false, mensagem: 'robotjs não carregou. Tecla indisponível até ele instalar direito.' };
  }
  const tecla = String(cmd.tecla || '').trim().toLowerCase();
  if (!tecla) return { ok: false, mensagem: 'Diz qual tecla apertar.' };
  const modificador = String(cmd.modificador || '').trim().toLowerCase();
  const mods = modificador ? modificador.split('+').map(function (m) { return m.trim(); }).filter(Boolean) : [];
  try {
    if (mods.length) robot.keyTap(tecla, mods);
    else robot.keyTap(tecla);
    return { ok: true, mensagem: 'Tecla ' + tecla + (mods.length ? ' + ' + mods.join('+') : '') + ' apertada.' };
  } catch (e) {
    return { ok: false, mensagem: 'Não consegui apertar a tecla: ' + (e && e.message ? e.message : e) };
  }
}

// Edita um arquivo LOCAL por linhas (mesma lógica da edição por linhas
// do Workspace): trocar/inserir/apagar, de baixo para cima, para os
// números das linhas não mudarem no meio do caminho. Ou reescreve o
// arquivo inteiro com { acao: 'substituir', novo: '<conteúdo completo>' }.
// Não mexe nos arquivos do próprio programa (sessão, trabalhador).
function executarEditarArquivoLocal(steps) {
  const caminho = String((steps && steps.caminho) || '').trim();
  if (!caminho) return { ok: false, mensagem: 'Diz qual arquivo editar.' };
  const resolvido = path.resolve(caminho);
  if (resolvido === PASTA_CASA || resolvido.startsWith(PASTA_CASA + path.sep)) {
    return { ok: false, mensagem: 'Não edito os arquivos do próprio programa.' };
  }
  let edicoes = steps.edicoes;
  if (typeof edicoes === 'string') { try { edicoes = JSON.parse(edicoes); } catch { return { ok: false, mensagem: 'Edições inválidas.' }; } }
  if (!Array.isArray(edicoes) || !edicoes.length) return { ok: false, mensagem: 'Diz as linhas que mudam no arquivo.' };
  let txt;
  try { txt = fs.readFileSync(resolvido, 'utf8'); } catch { return { ok: false, mensagem: 'Não achei o arquivo: ' + caminho }; }
  if (txt.length > 200 * 1024) return { ok: false, mensagem: 'Arquivo muito grande para editar por linhas.' };
  const linhas = txt.split('\n');
  const norm = [];
  for (const e of edicoes) {
    const acao = String(e.acao || 'trocar').toLowerCase();
    if (acao === 'substituir') {
      if (typeof e.novo !== 'string') return { ok: false, mensagem: 'Falta o conteúdo novo do arquivo.' };
      norm.push({ acao, novo: e.novo });
      continue;
    }
    const de = Number(e.de);
    const ate = e.ate == null ? de : Number(e.ate);
    if (!['trocar', 'inserir', 'apagar'].includes(acao)) return { ok: false, mensagem: 'Ação inválida: ' + acao + '.' };
    if (acao === 'inserir') {
      if (!Number.isInteger(de) || de < 0 || de > linhas.length) return { ok: false, mensagem: 'Linha inválida para inserir: ' + e.de + '.' };
    } else {
      if (!Number.isInteger(de) || de < 1 || de > linhas.length) return { ok: false, mensagem: 'Linha inválida: ' + e.de + '.' };
      if (!Number.isInteger(ate) || ate < de || ate > linhas.length) return { ok: false, mensagem: 'Linha final inválida: ' + e.ate + '.' };
    }
    if (acao !== 'apagar' && typeof e.novo !== 'string') return { ok: false, mensagem: 'Falta o novo conteúdo da edição.' };
    norm.push({ acao, de, ate, novo: typeof e.novo === 'string' ? e.novo : '' });
  }
  const sub = norm.find((e) => e.acao === 'substituir');
  if (sub) {
    if (norm.length > 1) return { ok: false, mensagem: 'Reescrever o arquivo inteiro não combina com edições por linhas.' };
    if (sub.novo.length > 200 * 1024) return { ok: false, mensagem: 'Conteúdo muito grande para reescrever o arquivo.' };
    try { fs.writeFileSync(resolvido, sub.novo, 'utf8'); } catch (e) {
      return { ok: false, mensagem: 'Não consegui salvar o arquivo: ' + (e && e.message ? e.message : e) };
    }
    const total = sub.novo ? sub.novo.split('\n').length : 0;
    return { ok: true, linhas: total, edicoes: 1, mensagem: 'Arquivo reescrito por inteiro: ' + caminho + ' (' + total + ' linhas agora).' };
  }
  norm.sort((a, b) => b.de - a.de);
  for (const e of norm) {
    const novas = e.novo ? e.novo.split('\n') : [];
    if (e.acao === 'trocar') linhas.splice(e.de - 1, e.ate - e.de + 1, ...novas);
    else if (e.acao === 'inserir') linhas.splice(e.de, 0, ...novas);
    else linhas.splice(e.de - 1, e.ate - e.de + 1);
  }
  try { fs.writeFileSync(resolvido, linhas.join('\n'), 'utf8'); } catch (e) {
    return { ok: false, mensagem: 'Não consegui salvar o arquivo: ' + (e && e.message ? e.message : e) };
  }
  return { ok: true, linhas: linhas.length, edicoes: norm.length, mensagem: 'Editado: ' + norm.length + (norm.length === 1 ? ' edição' : ' edições') + ' em ' + caminho + ' (' + linhas.length + ' linhas agora).' };
}

// Lê um arquivo LOCAL e devolve o conteúdo com as linhas numeradas
// (1|..., igual à leitura do Workspace), para ver o que tem nele
// antes de editar. Não mexe nos arquivos do próprio programa.
function executarLerArquivoLocal(steps) {
  const caminho = String((steps && steps.caminho) || '').trim();
  if (!caminho) return { ok: false, mensagem: 'Diz qual arquivo ler.' };
  const resolvido = path.resolve(caminho);
  if (resolvido === PASTA_CASA || resolvido.startsWith(PASTA_CASA + path.sep)) {
    return { ok: false, mensagem: 'Não leio os arquivos do próprio programa.' };
  }
  let txt;
  try { txt = fs.readFileSync(resolvido, 'utf8'); } catch { return { ok: false, mensagem: 'Não achei o arquivo: ' + caminho }; }
  if (txt.length > 200 * 1024) return { ok: false, mensagem: 'Arquivo muito grande para ler.' };
  const linhas = txt.split('\n');
  const numerado = linhas.map((l, i) => (i + 1) + '|' + l).join('\n');
  return { ok: true, linhas: linhas.length, conteudo: numerado, mensagem: 'Lido: ' + caminho + ' (' + linhas.length + ' linhas).' };
}

// Cria um arquivo NOVO no computador com o conteúdo dado. Se o
// arquivo já existir, não sobrescreve — para mudar o conteúdo é o
// editar. Cria as pastas do caminho se não existirem.
function executarCriarArquivoLocal(steps) {
  const caminho = String((steps && steps.caminho) || '').trim();
  if (!caminho) return { ok: false, mensagem: 'Diz o nome do arquivo para criar.' };
  const conteudo = typeof steps.conteudo === 'string' ? steps.conteudo : '';
  if (conteudo.length > 200 * 1024) return { ok: false, mensagem: 'Conteúdo muito grande para criar o arquivo.' };
  const resolvido = path.resolve(caminho);
  if (resolvido === PASTA_CASA || resolvido.startsWith(PASTA_CASA + path.sep)) {
    return { ok: false, mensagem: 'Não crio arquivos dentro da pasta do próprio programa.' };
  }
  if (fs.existsSync(resolvido)) return { ok: false, mensagem: 'Já existe um arquivo com esse nome: ' + caminho + '. Para mudar o conteúdo dele, é editar.' };
  try {
    fs.mkdirSync(path.dirname(resolvido), { recursive: true });
    fs.writeFileSync(resolvido, conteudo, 'utf8');
  } catch (e) {
    return { ok: false, mensagem: 'Não consegui criar o arquivo: ' + (e && e.message ? e.message : e) };
  }
  const total = conteudo ? conteudo.split('\n').length : 0;
  return { ok: true, linhas: total, mensagem: 'Arquivo criado: ' + caminho + (total ? ' (' + total + ' linhas).' : '.') };
}

// Cria uma pasta no computador (vale para pasta dentro de pasta). Se
// a pasta já existir, não é erro — devolve ok dizendo que já existe.
function executarCriarPastaLocal(steps) {
  const caminho = String((steps && steps.caminho) || '').trim();
  if (!caminho) return { ok: false, mensagem: 'Diz o nome da pasta para criar.' };
  const resolvido = path.resolve(caminho);
  if (resolvido === PASTA_CASA || resolvido.startsWith(PASTA_CASA + path.sep)) {
    return { ok: false, mensagem: 'Não crio pastas dentro da pasta do próprio programa.' };
  }
  if (fs.existsSync(resolvido)) {
    if (!fs.statSync(resolvido).isDirectory()) return { ok: false, mensagem: 'Já existe um arquivo com esse nome: ' + caminho + '.' };
    return { ok: true, mensagem: 'A pasta já existe: ' + caminho + '.' };
  }
  try {
    fs.mkdirSync(resolvido, { recursive: true });
  } catch (e) {
    return { ok: false, mensagem: 'Não consegui criar a pasta: ' + (e && e.message ? e.message : e) };
  }
  return { ok: true, mensagem: 'Pasta criada: ' + caminho + '.' };
}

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

function encurtar(t, max = 2000) {
  if (t.length <= max) return t;
  return t.slice(0, 500) + '\n... (cortado) ...\n' + t.slice(-(max - 530));
}

function executarRun(cmd) {
  const comando = String(cmd.comando || '').trim();
  if (!comando) return Promise.resolve({ ok: false, mensagem: 'Comando vazio.' });
  return new Promise((resolve) => {
    exec(comando, { timeout: TEMPO_MAX_RUN, maxBuffer: 10 * 1024 * 1024, windowsHide: true }, (falha, stdout, stderr) => {
      const saida = ((stdout || '') + (stderr || '')).trim();
      if (falha) {
        const motivo = falha.killed ? 'tempo esgotado' : 'código ' + (falha.code || '?');
        resolve({ ok: false, mensagem: encurtar('Comando falhou (' + motivo + '):\n' + (saida || falha.message)) });
      } else {
        resolve({ ok: true, mensagem: encurtar(saida || '(sem saída)') });
      }
    });
  });
}

async function executarComando(cmd) {
  if (!TIPOS_PERMITIDOS.has(cmd.tipo)) {
    const info = TIPO_INFO[cmd.tipo];
    const nome = info ? info.nome : ('o comando ' + cmd.tipo);
    const opcoes = info ? info.opcoes : "'Tudo'";
    return { ok: false, mensagem: 'Isso está desligado aqui no programa (' + nome + '). Para ligar, escolha ' + opcoes + ' no menu quando abrir o programa.' };
  }
  switch (cmd.tipo) {
    case 'screenshot': return executarScreenshot();
    case 'click': return executarClick(cmd);
    case 'type': return executarType(cmd);
    case 'tecla': return executarTecla(cmd);
    case 'run': return executarRun(cmd);
    default: return { ok: false, mensagem: 'Tipo de comando desconhecido: ' + cmd.tipo };
  }
}

async function buscarComandos(sessao) {
  let token;
  try { token = await tokenValido(sessao); } catch { throw new Error('nao-autorizado'); }
  const { status, corpo } = await chamarWorker('/api/code/comandos', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  if (status === 401 || status === 403) throw new Error('nao-autorizado');
  if (status !== 200 || !corpo) return [];
  if (Array.isArray(corpo)) return corpo;
  if (Array.isArray(corpo.comandos)) return corpo.comandos;
  return [];
}

async function enviarResultado(sessao, id, resultado) {
  const corpo = { ok: !!resultado.ok };
  if (resultado.imagemBase64) corpo.imagemBase64 = resultado.imagemBase64;
  if (resultado.mensagem) corpo.mensagem = resultado.mensagem;
  let token;
  try { token = await tokenValido(sessao); } catch { throw new Error('nao-autorizado'); }
  const { status } = await chamarWorker('/api/code/comandos/' + encodeURIComponent(id) + '/resultado', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo)
  });
  return status === 200;
}

const ARQ_FUNCOES = path.join(PASTA_CASA, 'funcoes.json');
const FUNCOES = {
  '1': { nome: 'Compartilhar a tela', tipos: ['screenshot', 'click', 'type', 'tecla'] },
  '2': { nome: 'Usar o computador', tipos: ['run'] },
  '3': { nome: 'Usar o computador e a tela', tipos: ['run', 'screenshot'] },
  '4': { nome: 'Tudo', tipos: ['screenshot', 'click', 'type', 'tecla', 'run'] }
};
const TIPO_INFO = {
  screenshot: { nome: 'o print da tela', opcoes: "'Compartilhar a tela', 'Usar o computador e a tela' ou 'Tudo'" },
  click: { nome: 'clicar na tela', opcoes: "'Compartilhar a tela' ou 'Tudo'" },
  type: { nome: 'escrever na tela', opcoes: "'Compartilhar a tela' ou 'Tudo'" },
  run: { nome: 'rodar comandos', opcoes: "'Usar o computador', 'Usar o computador e a tela' ou 'Tudo'" }
};
let TIPOS_PERMITIDOS = new Set(FUNCOES['4'].tipos);
let FUNCAO_ESCOLHIDA = '4';

function aplicarFuncoes(escolha) {
  const e = FUNCOES[escolha] ? escolha : '4';
  FUNCAO_ESCOLHIDA = e;
  TIPOS_PERMITIDOS = new Set(FUNCOES[e].tipos);
  salvarJson(ARQ_FUNCOES, { escolha: e });
  return e;
}

async function escolherFuncoes() {
  // Sem menu: o programa faz tudo de uma vez (tela e arquivos),
  // sem o usuário precisar escolher. Para mudar o que a IA pode
  // fazer, use /modo 1-4 no terminal.
  aplicarFuncoes('4');
  console.log('Fazendo tudo: tela e arquivos.');
  return '4';
}

let rl = null;
let responder = null;
let spin = null;
let chatId = null;
// Quantas respostas estão chegando ao mesmo tempo. Mandar uma mensagem
// nova não espera a anterior terminar: cada uma vira uma tarefa que
// roda junto com as outras (no plano pago; no grátis, uma de cada vez).
let conversasAtivas = 0;
let conversando = false; // true enquanto houver alguma resposta chegando
// Exibição: as respostas não podem se misturar na tela. A primeira que
// chega escreve ao vivo; as outras guardam o texto e mostram tudo em
// bloco quando chega a vez delas.
let seqConversas = 0;
let exibindo = null; // conversa que está escrevendo ao vivo agora
let filaExibir = []; // conversas esperando a vez de aparecer
// Fim da resposta (baixar arquivo, pedir permissão): um de cada vez,
// para duas perguntas não aparecerem juntas no terminal.
let filaFim = Promise.resolve();
// Estado de digitação: enquanto ele digita, a resposta acumula num
// buffer para não apagar o que ele está escrevendo.
let digitando = false;
let pausarSaida = false;
let textoPausado = '';
let processandoLinha = false;

const AJUDA = [
  ['/ajuda', 'mostra esta lista'],
  ['/status', 'modo, pasta e permissões'],
  ['/modo 1-4', 'muda o que a IA pode fazer'],
  ['/auto', 'liga/desliga rodar comandos sem perguntar'],
  ['/pasta <caminho>', 'muda a pasta onde os comandos rodam'],
  ['/novo', 'começa uma conversa nova'],
  ['/limpar', 'limpa a tela'],
  ['!comando', 'roda um comando seu, direto'],
  ['/versao', 'mostra a versão do programa'],
  ['/atualizar', 'baixa a versão nova e reinstala'],
  ['/logout', 'apaga o login e sai'],
  ['/sair', 'fecha o programa']
];

function mostrarPrompt() {
  if (rl && !responder && (!conversando || digitando)) rl.prompt();
}

// Escreve um pedaço da resposta; enquanto o usuário digita, o texto
// acumula num buffer para não apagar o que ele está escrevendo.
function escreverResposta(texto) {
  if (pausarSaida) { textoPausado += texto; return; }
  process.stdout.write(texto);
}

// Descarrega o texto acumulado enquanto ele digitava, numa linha nova.
function descarregarPausa() {
  if (!textoPausado) return;
  const t = textoPausado; textoPausado = '';
  if (rl && digitando) {
    readline.clearLine(process.stdout, 0);
    readline.cursorTo(process.stdout, 0);
  }
  process.stdout.write(t);
  if (!t.endsWith('\n')) process.stdout.write('\n');
}

// Passa a vez de escrever na tela para a próxima resposta. Quando a
// resposta que estava ao vivo termina, a próxima da fila mostra o texto
// que guardou e passa a escrever ao vivo. Se a próxima já terminou,
// passa a vez de novo na hora.
function passarVez(ctx) {
  if (exibindo !== ctx) return; // não era quem escrevia: nada a passar
  exibindo = null;
  ctx.aoVivo = false;
  const prox = filaExibir.shift();
  if (!prox) return;
  exibindo = prox;
  prox.aoVivo = true;
  if (prox.buf) { escreverResposta(prox.buf); prox.buf = ''; }
  if (prox.terminou) passarVez(prox);
}

function avisarNaTela(fn) {
  if (process.stdout.isTTY) process.stdout.write('\r\x1b[2K');
  fn();
  mostrarPrompt();
}

function perguntarAgora(texto, prazo) {
  if (!process.stdin.isTTY) return Promise.resolve('');
  process.stdout.write(texto);
  return new Promise((resolve) => {
    const t = setTimeout(() => { responder = null; console.log(''); resolve(''); }, prazo);
    responder = (r) => { clearTimeout(t); responder = null; resolve(r.trim().toLowerCase()); };
  });
}

async function ativarConector(sessao) {
  try {
    const tokenid = await tokenValido(sessao);
    const { corpo } = await chamarWorker('/api/ia/connectors?tokenid=' + encodeURIComponent(tokenid));
    if (!corpo || !corpo.connectors || corpo.connectors.codeia) return;
    const r = await chamarWorker('/api/ia/connectors', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokenid, name: 'codeia', active: true })
    });
    if (r.status === 200) ok('Liguei o conector Kloewa Code IA na sua conta.');
    else aviso('Ligue o Kloewa Code IA na página de Conectores.');
  } catch { aviso('Não consegui conferir o conector Kloewa Code IA.'); }
}

async function liberarPermissao(sessao, pedido) {
  const r = await perguntarAgora('\n' + c.amarelo('? A IA precisa de permissão: ') + c.forte(pedido.label || pedido.rotulo || pedido.permissao) +
    c.cinza('\n  [s] só agora  [a] sempre  [n] não: '), 120000);
  if (!['s', 'sim', 'a'].includes(r)) return false;
  const { status } = await chamarWorker('/api/ia/permissoes', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tokenid: await tokenValido(sessao), conector: pedido.conector, permissao: pedido.permissao, modo: r === 'a' ? 'sempre' : 'uma_vez' })
  });
  if (status !== 200) erro('Não consegui liberar a permissão.');
  return status === 200;
}

async function baixarArquivo(sessao, info) {
  try {
    const url = new URL(info.url);
    if (url.origin !== new URL(WORKER).origin) return console.log('Arquivo: ' + info.url);
    url.searchParams.set('tokenid', await tokenValido(sessao));
    url.searchParams.set('download', 'true');
    const r = await fetch(url);
    if (!r.ok) throw new Error('erro ' + r.status);
    const nome = path.basename(String(info.name || 'arquivo'));
    const ext = path.extname(nome);
    let destino = path.join(process.cwd(), nome);
    for (let i = 2; fs.existsSync(destino); i++) destino = path.join(process.cwd(), path.basename(nome, ext) + '-' + i + ext);
    fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
    ok('Baixado: ' + destino);
  } catch (e) { erro('Não consegui baixar ' + (info.name || 'o arquivo') + ': ' + e.message); }
}

function filtrarBlocos(escrever, aoAchar) {
  let pend = '';
  return {
    juntar(texto) {
      pend += texto;
      let m;
      while ((m = pend.match(/\[([A-Z_]{3,})\]\s*([\s\S]*?)\s*\[\/\1\]/))) {
        escrever(pend.slice(0, m.index));
        aoAchar(m[1], m[2]);
        pend = pend.slice(m.index + m[0].length);
      }
      const corte = pend.search(/\[(?:[A-Z_]{3,}\]|[A-Z_]*$)/);
      const ate = corte < 0 ? pend.length : corte;
      escrever(pend.slice(0, ate));
      pend = pend.slice(ate);
    },
    fim() { escrever(pend); pend = ''; }
  };
}

function pedirPermissao(comando) {
  if (AUTO) return Promise.resolve(true);
  if (!process.stdin.isTTY) return Promise.resolve(false);
  if (spin) { spin.parar(); spin = null; }
  console.log('\n' + c.amarelo('? A IA quer rodar:') + '\n  ' + c.forte(comando));
  process.stdout.write(c.cinza('  [s] sim  [n] não  [a] sempre (nesta sessão): '));
  return new Promise((resolve) => {
    const t = setTimeout(() => { responder = null; console.log(c.cinza('\n  sem resposta: negado')); resolve(false); }, 45000);
    responder = (r) => {
      clearTimeout(t);
      responder = null;
      const v = r.trim().toLowerCase();
      if (v === 'a') AUTO = true;
      resolve(v === 's' || v === 'a' || v === 'sim');
    };
  });
}

// Comandos já vistos (polling ou WebSocket): evita executar o mesmo
// comando duas vezes quando ele chega pelos dois caminhos. O conjunto
// é compartilhado entre o polling e o WebSocket.
const comandosVistos = new Set();
function marcarVisto(id) {
  comandosVistos.add(id);
  // Não cresce sem fim: tira os mais antigos quando passa de 2000.
  while (comandosVistos.size > 2000) {
    const primeiro = comandosVistos.values().next().value;
    comandosVistos.delete(primeiro);
  }
}

async function tratarComando(sessao, cmd) {
  const detalhe = cmd.tipo === 'click' ? '(' + cmd.x + ', ' + cmd.y + ')'
    : cmd.tipo === 'run' ? String(cmd.comando || '').slice(0, 60) : '';
  avisarNaTela(() => console.log(c.azul('● ') + c.forte(cmd.tipo) + ' ' + c.cinza(detalhe)));
  let resultado;
  if (cmd.tipo === 'run' && TIPOS_PERMITIDOS.has('run') && !(await pedirPermissao(String(cmd.comando || '')))) {
    resultado = { ok: false, mensagem: 'A pessoa não autorizou este comando no computador.' };
  } else {
    resultado = await executarComando(cmd);
  }
  let enviado = false;
  for (let i = 0; i < 3 && !enviado; i++) {
    try { enviado = await enviarResultado(sessao, cmd.id, resultado); } catch {}
    if (!enviado) await sleep(2000);
  }
  avisarNaTela(() => {
    const linha = resultado.mensagem && cmd.tipo !== 'screenshot' ? String(resultado.mensagem).split('\n')[0].slice(0, 100) : '';
    console.log('  ' + (resultado.ok ? c.verde('⎿ feito ') : c.vermelho('⎿ falhou ')) + c.cinza(linha) +
      (enviado ? '' : c.amarelo(' (não consegui avisar o servidor)')));
  });
  return resultado;
}

async function ouvirComandos(estado) {
  let fila = Promise.resolve();
  let ultimoComando = 0;
  let falhas = 0;
  while (true) {
    try {
      for (const cmd of await buscarComandos(estado.sessao)) {
        if (!cmd || !cmd.id || !cmd.tipo || comandosVistos.has(cmd.id)) continue;
        marcarVisto(cmd.id);
        ultimoComando = Date.now();
        fila = fila.then(() => tratarComando(estado.sessao, cmd)).catch((e) => erro(e.message));
      }
      falhas = 0;
    } catch (e) {
      if (e && e.message === 'nao-autorizado') {
        if (EM_SEGUNDO_PLANO) {
          // Sem terminal não dá para mostrar o QR Code: registra e sai.
          console.log('A sessão acabou. Rode kloewa de novo para entrar, depois kloewa --fundo.');
          try { fs.unlinkSync(ARQ_PID_FUNDO); } catch {}
          process.exit(1);
        }
        aviso('Preciso que você entre de novo.');
        apagarArquivo(ARQ_SESSAO);
        estado.sessao = await fazerLogin();
      } else if (++falhas === 1) {
        avisarNaTela(() => aviso('Sem conexão com o servidor (' + e.message + '). Vou continuar tentando.'));
      }
    }
    await sleep(Date.now() - ultimoComando < 60000 ? 2000 : INTERVALO_COMANDOS);
  }
}

// ---------- WebSocket persistente dos comandos (Kloewa Code IA) ----------
// UM socket longo em /api/code/ws: a IA empurra o comando na hora e o
// resultado volta pelo mesmo socket, casado pelo id. Se o socket cair,
// o polling (ouvirComandos) continua sozinho — nada se perde.
// Envelope: { type, id, data }. type "comando": servidor -> CLI;
// type "resultado": CLI -> servidor; type "ping"/"pong": mantém vivo.
let wsComandos = null;
let wsComandosBackoff = 2000;
let wsComandosPingTimer = null;
let filaComandosWs = Promise.resolve();

function enviarWsComando(msg) {
  if (wsComandos && wsComandos.readyState === 1) {
    try { wsComandos.send(JSON.stringify(msg)); return true; } catch { return false; }
  }
  return false;
}

// Um comando que chegou pelo WebSocket: executa (com as mesmas travas
// de sempre — pedirPermissao para rodar, TIPOS_PERMITIDOS) e responde
// pelo socket. O tratarComando já grava o resultado por HTTP também
// (backup, para o caso do socket cair no meio).
async function aoComandoWs(estado, cmd) {
  if (!cmd || !cmd.id || !cmd.tipo) return;
  if (comandosVistos.has(cmd.id)) return;
  marcarVisto(cmd.id);
  const resultado = await tratarComando(estado.sessao, cmd);
  enviarWsComando({ type: 'resultado', id: cmd.id, data: resultado });
}

// Mantém o socket de comandos aberto, reconectando com backoff quando
// cai. Roda em segundo plano junto com o polling (que é o fallback).
// Recebe o estado (não a sessão), porque o login pode ser refeito e
// o estado sempre tem a sessão atual.
async function manterWsComandos(estado) {
  if (typeof WebSocket === 'undefined') return;
  while (true) {
    let token;
    try { token = await tokenValido(estado.sessao); } catch { await sleep(10000); continue; }
    await new Promise((resolve) => {
      let ws;
      try {
        ws = new WebSocket(WORKER.replace('https://', 'wss://') + '/api/code/ws?tokenid=' + encodeURIComponent(token));
      } catch { resolve(); return; }
      wsComandos = ws;
      ws.onopen = () => {
        wsComandosBackoff = 2000; // conectou: zera o backoff
        try { clearInterval(wsComandosPingTimer); } catch {}
        // Heartbeat: ping a cada 25s para o canal não morrer parado.
        wsComandosPingTimer = setInterval(() => { enviarWsComando({ type: 'ping' }); }, 25000);
      };
      ws.onmessage = (ev) => {
        let m;
        try { m = JSON.parse(ev.data); } catch { return; }
        if (m.type === 'pong') return;
        if (m.type === 'comando' && m.data) {
          filaComandosWs = filaComandosWs.then(() => aoComandoWs(estado, m.data)).catch(() => {});
        }
      };
      const fechar = () => {
        try { clearInterval(wsComandosPingTimer); } catch {}
        if (wsComandos === ws) wsComandos = null;
        resolve();
      };
      ws.onclose = fechar;
      ws.onerror = () => { try { ws.close(); } catch {} };
    });
    await sleep(wsComandosBackoff);
    wsComandosBackoff = Math.min(wsComandosBackoff * 2, 30000);
  }
}

// ---------- Rede de trabalhadores (segundo canal, geral) ----------
// UM socket longo em /api/ndc/ws: o programa vira um trabalhador da
// rede e recebe tarefas (ler arquivo, editar arquivo, rodar comando,
// print, clique, tecla). Envelope: { v, type, msg_id, task_id, ts, payload }.
// O registro leva um worker_id persistente (não muda a cada reconexão)
// e as capacidades; o servidor responde com register_ack e as tarefas
// que ainda estavam com este trabalhador. Se o socket cair, o outro
// canal (tela) e o polling continuam — nada se perde.
const ARQ_TRABALHADOR = path.join(PASTA_CASA, 'trabalhador.json');
const NDC_CAPACIDADES = ['ler_arquivo', 'editar_arquivo', 'criar_arquivo', 'criar_pasta', 'rodar_comando', 'print', 'clique', 'tecla'];
let wsNdc = null;
let wsNdcBackoff = 1000;
let wsNdcPingTimer = null;
let filaNdc = Promise.resolve();
let ndcConectado = false;
let ndcJobsAtivos = 0;
// Tarefas já vistas: uma tarefa que chegar duas vezes executa UMA vez
// só; na segunda, devolve o resultado guardado.
const tarefasNdcVistas = new Set();
const tarefasNdcResultados = new Map();
const tarefasNdcCanceladas = new Set();
function marcarTarefaNdcVista(id) {
  tarefasNdcVistas.add(id);
  while (tarefasNdcVistas.size > 2000) {
    const primeiro = tarefasNdcVistas.values().next().value;
    tarefasNdcVistas.delete(primeiro);
  }
}

function lerTrabalhadorId() {
  const salvo = lerJson(ARQ_TRABALHADOR);
  if (salvo && typeof salvo.worker_id === 'string' && salvo.worker_id.trim()) return salvo.worker_id;
  const id = crypto.randomUUID();
  try { salvarJson(ARQ_TRABALHADOR, { worker_id: id, criadoEm: Date.now() }); } catch {}
  return id;
}

function enviarWsNdc(msg) {
  if (wsNdc && wsNdc.readyState === 1) {
    try { wsNdc.send(JSON.stringify(msg)); return true; } catch { return false; }
  }
  return false;
}

// Uma tarefa que chegou pela rede: aceita em até 5s, executa (com as
// mesmas travas de sempre — pedirPermissao para rodar comando,
// TIPOS_PERMITIDOS) e responde o resultado pelo socket.
async function aoTarefaNdc(estado, tarefa) {
  const taskId = tarefa && tarefa.task_id;
  const p = tarefa && tarefa.payload;
  if (!taskId || !p || typeof p !== 'object') return;
  if (tarefasNdcVistas.has(taskId)) {
    const guardado = tarefasNdcResultados.get(taskId);
    if (guardado) enviarWsNdc({ v: 1, type: 'task_result', msg_id: crypto.randomUUID(), task_id: taskId, ts: Date.now(), payload: guardado });
    return;
  }
  marcarTarefaNdcVista(taskId);
  if (tarefasNdcCanceladas.has(taskId)) {
    const cancelado = { status: 'cancelled', output: { mensagem: 'Tarefa cancelada.' }, duration_ms: 0 };
    tarefasNdcResultados.set(taskId, cancelado);
    enviarWsNdc({ v: 1, type: 'task_result', msg_id: crypto.randomUUID(), task_id: taskId, ts: Date.now(), payload: cancelado });
    return;
  }
  const kind = String(p.kind || '');
  const MAPA_TIPO = { ler_arquivo: 'run', editar_arquivo: 'run', criar_arquivo: 'run', criar_pasta: 'run', rodar_comando: 'run', print: 'screenshot', clicar: 'click', tecla: 'tecla' };
  const tipo = MAPA_TIPO[kind];
  const inicio = Date.now();
  const rejeitar = (motivo) => {
    enviarWsNdc({ v: 1, type: 'task_reject', msg_id: crypto.randomUUID(), task_id: taskId, ts: Date.now(), payload: { reason: motivo } });
  };
  if (!tipo) { rejeitar('tipo desconhecido: ' + kind); return; }
  if (!TIPOS_PERMITIDOS.has(tipo)) { rejeitar('desligado aqui no programa'); return; }
  enviarWsNdc({ v: 1, type: 'task_accept', msg_id: crypto.randomUUID(), task_id: taskId, ts: Date.now(), payload: {} });
  const steps = (p.steps && typeof p.steps === 'object') ? p.steps : {};
  ndcJobsAtivos++;
  let resultado;
  try {
    if (kind === 'ler_arquivo') resultado = executarLerArquivoLocal(steps);
    else if (kind === 'editar_arquivo') resultado = executarEditarArquivoLocal(steps);
    else if (kind === 'criar_arquivo') resultado = executarCriarArquivoLocal(steps);
    else if (kind === 'criar_pasta') resultado = executarCriarPastaLocal(steps);
    else if (kind === 'rodar_comando') {
      if (!(await pedirPermissao(String(steps.comando || '')))) resultado = { ok: false, mensagem: 'A pessoa não autorizou este comando no computador.' };
      else resultado = await executarRun({ comando: steps.comando });
    }
    else if (kind === 'print') resultado = await executarScreenshot();
    else if (kind === 'clicar') resultado = executarClick({ x: steps.x, y: steps.y });
    else if (kind === 'tecla') resultado = executarTecla({ tecla: steps.tecla, modificador: steps.modificador });
    else resultado = { ok: false, mensagem: 'Tipo desconhecido: ' + kind };
  } catch (e) {
    resultado = { ok: false, mensagem: 'Falhou: ' + (e && e.message ? e.message : e) };
  } finally {
    ndcJobsAtivos = Math.max(0, ndcJobsAtivos - 1);
  }
  const saida = { status: resultado.ok ? 'ok' : 'error', output: {}, duration_ms: Date.now() - inicio };
  if (typeof resultado.mensagem === 'string') saida.output.mensagem = resultado.mensagem;
  if (typeof resultado.imagemBase64 === 'string') saida.output.imagemBase64 = resultado.imagemBase64;
  if (typeof resultado.linhas === 'number') saida.output.linhas = resultado.linhas;
  if (typeof resultado.edicoes === 'number') saida.output.edicoes = resultado.edicoes;
  if (typeof resultado.conteudo === 'string') saida.output.conteudo = resultado.conteudo;
  if (!resultado.ok) saida.error = resultado.mensagem || 'falhou';
  tarefasNdcResultados.set(taskId, saida);
  while (tarefasNdcResultados.size > 20) {
    const primeiro = tarefasNdcResultados.keys().next().value;
    tarefasNdcResultados.delete(primeiro);
  }
  avisarNaTela(() => console.log(c.azul('● ') + c.forte('rede') + ' ' + c.cinza(kind + ' ' + (resultado.ok ? 'feito' : 'falhou'))));
  enviarWsNdc({ v: 1, type: 'task_result', msg_id: crypto.randomUUID(), task_id: taskId, ts: Date.now(), payload: saida });
}

// Mantém o socket da rede aberto, reconectando com backoff (1s→30s +
// jitter) quando cai. Roda em segundo plano junto com o polling e com
// o WebSocket de tela, no modo normal e no --fundo-daemon. Recebe o
// estado (não a sessão), porque o login pode ser refeito e o estado
// sempre tem a sessão atual.
async function manterWsNdc(estado) {
  if (typeof WebSocket === 'undefined') return;
  while (true) {
    let token;
    try { token = await tokenValido(estado.sessao); } catch { await sleep(10000); continue; }
    await new Promise((resolve) => {
      let ws;
      try {
        ws = new WebSocket(WORKER.replace('https://', 'wss://') + '/api/ndc/ws?tokenid=' + encodeURIComponent(token));
      } catch { resolve(); return; }
      wsNdc = ws;
      ws.onopen = () => {
        wsNdcBackoff = 1000; // conectou: zera o backoff
        try { clearInterval(wsNdcPingTimer); } catch {}
        wsNdcPingTimer = setInterval(() => {
          enviarWsNdc({ v: 1, type: 'heartbeat', msg_id: crypto.randomUUID(), ts: Date.now(), payload: { worker_id: lerTrabalhadorId(), active_jobs: ndcJobsAtivos } });
        }, 10000);
        enviarWsNdc({ v: 1, type: 'register', msg_id: crypto.randomUUID(), ts: Date.now(), payload: {
          worker_id: lerTrabalhadorId(), hostname: os.hostname(), os: process.platform, arch: process.arch,
          cli_version: VERSAO, capabilities: NDC_CAPACIDADES, max_concurrency: 1
        } });
      };
      ws.onmessage = (ev) => {
        let m;
        try { m = JSON.parse(ev.data); } catch { return; }
        if (m.type === 'pong' || m.type === 'heartbeat_ack') return;
        if (m.type === 'register_ack') {
          if (!ndcConectado) {
            ndcConectado = true;
            avisarNaTela(() => console.log(c.verde('✔ ') + 'Conectado à rede.'));
          }
          const resume = (m.payload && Array.isArray(m.payload.resume)) ? m.payload.resume : [];
          for (const r of resume) {
            filaNdc = filaNdc.then(() => aoTarefaNdc(estado, { task_id: r.task_id, payload: r.payload })).catch(() => {});
          }
          return;
        }
        if (m.type === 'task_assign' && m.task_id && m.payload) {
          filaNdc = filaNdc.then(() => aoTarefaNdc(estado, { task_id: m.task_id, payload: m.payload })).catch(() => {});
          return;
        }
        if (m.type === 'task_cancel' && m.task_id) {
          tarefasNdcCanceladas.add(m.task_id);
          return;
        }
        if (m.type === 'error') {
          avisarNaTela(() => aviso('A rede respondeu com erro.'));
          return;
        }
      };
      const fechar = () => {
        try { clearInterval(wsNdcPingTimer); } catch {}
        ndcConectado = false;
        if (wsNdc === ws) wsNdc = null;
        resolve();
      };
      ws.onclose = fechar;
      ws.onerror = () => { try { ws.close(); } catch {} };
    });
    const espera = Math.min(30000, wsNdcBackoff) + Math.floor(Math.random() * 1000);
    await sleep(espera);
    wsNdcBackoff = Math.min(wsNdcBackoff * 2, 30000);
  }
}

async function conversar(sessao, mensagem) {
  if (typeof WebSocket === 'undefined') {
    aviso('Para conversar pelo terminal, instale o Node.js 22 ou mais novo.');
    return;
  }
  const tokenid = await tokenValido(sessao);
  // Cada mensagem é uma tarefa nova, que roda junto com as outras.
  const ctx = { id: ++seqConversas, buf: '', aoVivo: false, terminou: false };
  conversasAtivas++;
  conversando = true;
  if (!exibindo) { exibindo = ctx; ctx.aoVivo = true; }
  else filaExibir.push(ctx);
  // A saída desta resposta: ao vivo na tela, ou guardada no buffer
  // até chegar a vez dela (para as respostas não se misturarem).
  const saida = (texto) => {
    if (!texto) return;
    if (ctx.aoVivo) escreverResposta(texto);
    else ctx.buf += texto;
  };
  if (ctx.aoVivo) {
    if (!spin) spin = girador('Pensando...');
  } else if (spin) {
    spin.texto('Pensando... (' + conversasAtivas + ' tarefas)');
  }
  let resto = '', escreveu = false;
  const pararGirador = () => { if (spin) { spin.parar(); spin = null; } };

  // Rosto do mascote: desenha UMA vez, quando a IA começa a falar, e
  // nunca mais mexe nele enquanto a resposta rola. Redesenhar a carinha
  // com matemática de cursor quebrava o texto em terminal estreito (o
  // rosto aparecia em pedaços por cima da resposta). O "falando" continua
  // visível pelo girador/status de uma linha só. O rosto tem 32 colunas
  // de largura: em terminal mais estreito que isso, nem desenha.
  const colunas = process.stdout.columns || 80;
  const rostoAtivo = COM_COR && process.stdout.isTTY && colunas >= 34;
  let rostoMostrado = false;

  const pedidos = [], baixar = [];
  const filtro = filtrarBlocos((t) => {
    if (!t || (!escreveu && !t.trim())) return;
    if (ctx.aoVivo) pararGirador();
    if (!escreveu) {
      if (rostoAtivo && !rostoMostrado) {
        // a IA começa a falar: mostra o rosto uma única vez (olho aberto)
        saida('\n' + animacao.desenharRosto(true, false) + '\n');
        rostoMostrado = true;
      } else {
        saida('\n');
      }
      saida(c.rosa('◆ '));
      escreveu = true;
    }
    const limpo = t.replace(/\x1b/g, '');
    saida(limpo);
  }, (tipo, corpo) => {
    let d;
    try { d = JSON.parse(corpo); } catch { return; }
    if (tipo === 'PERMISSAO') pedidos.push(d);
    else if (tipo === 'FILE' && d.url) baixar.push(d);
  });

  const tratar = (bloco) => {
    let evento = '', dados = '';
    for (const l of bloco.split('\n')) {
      if (l.startsWith('event:')) evento = l.slice(6).trim();
      if (l.startsWith('data:')) dados += l.slice(5).trim();
    }
    let d;
    try { d = JSON.parse(dados); } catch { return; }
    if (evento === 'chatId') chatId = d.chatId;
    else if (evento === 'delta' && d.text) {
      filtro.juntar(String(d.text));
    } else if (evento === 'step' || evento === 'status') {
      // Mostra o que a IA está fazendo (ex.: "Lendo o arquivo...") em
      // vez de só "Pensando...". Antes o rótulo era descartado porque o
      // primeiro texto da resposta já tinha matado o spinner.
      const textoPasso = d.text || 'Trabalhando...';
      if (ctx.aoVivo && spin) spin.texto(textoPasso);
      else if (ctx.aoVivo && !escreveu) spin = girador(textoPasso);
      else saida('\n' + c.cinza('○ ' + textoPasso) + '\n');
    } else if (evento === 'tool') {
      if (ctx.aoVivo) pararGirador();
      saida((d.ok ? c.verde('● ') : c.vermelho('● ')) + c.cinza(d.name) + '\n');
      escreveu = false;
      if (ctx.aoVivo) spin = girador('Pensando...');
    } else if (evento === 'error' || evento === 'warn') {
      if (ctx.aoVivo) pararGirador();
      saida(c.vermelho('✖ ') + (d.erro || 'Erro na IA.') + '\n');
    }
  };

  await new Promise((resolve) => {
    const ws = new WebSocket(WORKER.replace('https://', 'wss://') + '/api/ia/ws');
    let terminado = false, vigia = null;
    const acabar = (falha) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(vigia);
      ctx.terminou = true;
      if (falha) saida(c.vermelho('✖ ') + falha + '\n');
      filtro.fim();
      saida('\n');
      if (ctx.aoVivo) {
        pararGirador();
        // mostra o que ficou acumulado enquanto ele digitava
        pausarSaida = false;
        descarregarPausa();
        // A resposta acabou: a próxima mostra o que guardou.
        passarVez(ctx);
      }
      conversasAtivas--;
      if (conversasAtivas <= 0) { conversasAtivas = 0; conversando = false; }
      try { ws.close(); } catch {}
      resolve();
    };
    const vigiar = () => { clearTimeout(vigia); vigia = setTimeout(() => acabar('A IA demorou demais para responder.'), 180000); };
    vigiar();
    ws.onopen = () => ws.send(JSON.stringify({
      tokenid,
      body: { message: mensagem, origem: "cli", ...(chatId ? { chatId } : {}), telaCompartilhada: TIPOS_PERMITIDOS.has('click') }
    }));
    ws.onmessage = (ev) => {
      vigiar();
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      if (m.erro) return acabar(m.erro);
      if (m.chunk) {
        resto += m.chunk;
        let i;
        while ((i = resto.indexOf('\n\n')) !== -1) { tratar(resto.slice(0, i)); resto = resto.slice(i + 2); }
      }
      if (m.fim) acabar();
    };
    ws.onerror = () => acabar('Não consegui falar com a IA.');
    ws.onclose = () => acabar('A conexão fechou antes do fim.');
  });
  // O texto da resposta já foi escrito em acabar. Aqui só o fim:
  // baixar arquivo e pedir permissão, um de cada vez, para duas
  // perguntas não aparecerem juntas. Não segura o prompt: a resposta
  // já acabou e a próxima mensagem já pode ir.
  let liberou = false;
  const vez = filaFim;
  filaFim = (async () => {
    try { await vez; } catch {}
    // Pausa a resposta que estiver chegando, para a pergunta de
    // permissão não se misturar com o texto dela.
    const estavaPausado = pausarSaida;
    pausarSaida = true;
    try {
      for (const a of baixar) await baixarArquivo(sessao, a);
      for (const p of pedidos) if (await liberarPermissao(sessao, p)) liberou = true;
    } catch {}
    pausarSaida = estavaPausado;
    if (!pausarSaida) descarregarPausa();
  })();
  await filaFim;
  if (liberou) await conversar(sessao, 'Permissão liberada. Pode continuar.');
}

// /atualizar: baixa a versão mais nova do GitHub e reinstala.
async function atualizar() {
  const BASE = 'https://raw.githubusercontent.com/Alexandre7888/alexandre7888.github.io/main/kloewa-code';
  const ARQUIVOS = [
    ['cli.js', path.join(PASTA_CLI, 'cli.js')],
    ['animacao.js', path.join(PASTA_CLI, 'animacao.js')],
    ['package.json', path.join(PASTA_CLI, 'package.json')],
    ['start.sh', path.join(PASTA_CLI, 'start.sh')],
    ['start.cmd', path.join(PASTA_CLI, 'start.cmd')],
    ['kloewa', path.join(PASTA_CLI, 'kloewa')],
    ['kloewa.cmd', path.join(PASTA_CLI, 'kloewa.cmd')],
    ['bibliotecas/package.json', path.join(PASTA_BIB, 'package.json')]
  ];
  console.log('Baixando a versão mais nova...');
  for (const [remoto, local] of ARQUIVOS) {
    try {
      const r = await fetch(BASE + '/' + remoto);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const texto = await r.text();
      if (!texto) throw new Error('arquivo vazio');
      fs.mkdirSync(path.dirname(local), { recursive: true });
      fs.writeFileSync(local, texto);
    } catch (e) {
      erro('Não consegui baixar ' + remoto + '. Veja se tem internet e tente de novo.');
      return;
    }
  }
  if (!fs.existsSync(path.join(PASTA_CLI, 'cli.js')) || !fs.existsSync(path.join(PASTA_CLI, 'package.json'))) {
    erro('Não consegui baixar. Veja se tem internet e tente de novo.');
    return;
  }
  if (process.platform !== 'win32') { try { fs.chmodSync(path.join(PASTA_CLI, 'kloewa'), 0o755); } catch {} }
  let nova = VERSAO;
  try { nova = JSON.parse(fs.readFileSync(path.join(PASTA_CLI, 'package.json'), 'utf8')).version || nova; } catch {}
  ok('Atualizado para a versão ' + nova + '. Feche e rode kloewa de novo.');
  process.exit(0);
}

async function tratarLinha(estado, linha) {
  const t = linha.trim();
  if (!t) return;
  if (t.startsWith('!')) {
    const r = await executarRun({ comando: t.slice(1) });
    console.log(r.ok ? r.mensagem : c.vermelho(r.mensagem));
    return;
  }
  if (!t.startsWith('/')) return conversar(estado.sessao, t);
  const [nome, ...args] = t.split(' ');
  const arg = args.join(' ').trim();
  switch (nome) {
    case '/ajuda': case '/help':
      AJUDA.forEach(([a, b]) => console.log('  ' + c.ciano(a.padEnd(18)) + c.cinza(b)));
      break;
    case '/status':
      console.log('  Modo:     ' + c.roxo(FUNCOES[FUNCAO_ESCOLHIDA].nome));
      console.log('  Pasta:    ' + c.ciano(process.cwd()));
      console.log('  Comandos: ' + (AUTO ? c.amarelo('rodam sem perguntar') : c.verde('pedem permissão')));
      break;
    case '/modo':
      if (FUNCOES[arg]) { aplicarFuncoes(arg); ok(FUNCOES[arg].nome); }
      else aviso('Use /modo 1, 2, 3 ou 4.');
      break;
    case '/auto':
      AUTO = !AUTO;
      AUTO ? aviso('Comandos da IA vão rodar SEM perguntar.') : ok('Vou pedir permissão antes de rodar.');
      break;
    case '/pasta':
      try { process.chdir(path.resolve(arg.replace(/^~/, os.homedir()) || '.')); ok(process.cwd()); }
      catch { erro('Não achei essa pasta.'); }
      break;
    case '/novo': chatId = null; ok('Conversa nova.'); break;
    case '/limpar': console.clear(); banner(); break;
    case '/versao':
      console.log('  Kloewa Code IA, versão ' + c.ciano(VERSAO));
      break;
    case '/atualizar':
      await atualizar();
      break;
    case '/logout': apagarArquivo(ARQ_SESSAO); ok('Login apagado.'); process.exit(0);
    case '/sair': console.log(c.roxo('Até mais!')); process.exit(0);
    default: aviso('Não conheço ' + nome + '. Digite /ajuda.');
  }
}

async function mascote(ms) {
  if (!COM_COR) return;
  const sair = () => { animacao.pararFala(); process.exit(0); };
  process.once('SIGINT', sair);
  // A abertura é a IA acordando e falando: olho aberto, só a boca mexendo.
  const parar = animacao.iniciarFala();
  await sleep(ms);
  parar();
  process.removeListener('SIGINT', sair);
}

async function main() {
  // Segura a CPU acordada (Termux): sem isso, ao ir para o navegador o
  // Android suspende o programa e a IA perde o terminal. Solta ao sair.
  segurarAcordado();
  process.on('exit', () => { try { soltarAcordado(); } catch {} });
  await mascote(2500);
  banner();

  const versaoNode = Number((process.versions.node || '0').split('.')[0]);
  if (versaoNode < 18) {
    erro('Precisa do Node.js 18 ou mais novo. O seu é ' + process.versions.node + '.');
    console.log('Baixe em https://nodejs.org e rode de novo.');
    process.exit(1);
  }

  await garantirBibliotecas();
  if (!qrcode) { try { qrcode = requireBib('qrcode-terminal'); } catch {} }
  if (!screenshot) { try { screenshot = requireBib('screenshot-desktop'); } catch {} }
  if (!robot) { try { robot = requireBib('robotjs'); } catch {} }

  const estado = { sessao: await garantirSessao() };
  await escolherFuncoes();
  await ativarConector(estado.sessao);

  console.log('');
  ok('Conectado. ' + c.cinza('Escreva para a IA, /ajuda para comandos, Ctrl+C para sair.'));
  console.log('');

  if (process.stdin.isTTY) {
    rl = readline.createInterface({
      input: process.stdin, output: process.stdout,
      prompt: c.forte(c.ciano('❯ ')),
      completer: (l) => {
        const nomes = AJUDA.map(([a]) => a.split(' ')[0]).filter((a) => a.startsWith('/'));
        return [l.startsWith('/') ? nomes.filter((n) => n.startsWith(l)) : [], l];
      }
    });
    rl.input.on('keypress', () => {
      // Começou a digitar enquanto a IA fala: para o girador e a
      // resposta acumula num buffer até ele enviar a mensagem. O rosto
      // do mascote não se mexe enquanto a resposta rola, então nada
      // apaga o que ele está escrevendo.
      if (!conversando || digitando) return;
      digitando = true;
      pausarSaida = true;
      if (spin) { spin.parar(); spin = null; }
      // sem rl.prompt() aqui: o readline redesenha a linha sozinho;
      // chamar prompt() dentro do keypress embaralha o cursor e a
      // primeira letra digitada vai parar no fim da mensagem.
    });
    rl.on('line', (linha) => {
      if (responder) return responder(linha);
      const t = linha.trim();
      // Ele digitou enquanto a resposta chegava: mostra o que acumulou.
      if (pausarSaida) { pausarSaida = false; descarregarPausa(); }
      digitando = false;
      if (!t) { mostrarPrompt(); return; }
      if (t.startsWith('/') || t.startsWith('!')) {
        // Comando do terminal: roda na hora, um de cada vez.
        if (processandoLinha) {
          console.log(c.cinza('  (espera o comando terminar)'));
          mostrarPrompt();
          return;
        }
        processandoLinha = true;
        tratarLinha(estado, t)
          .catch((e) => erro(e.message))
          .finally(() => { processandoLinha = false; mostrarPrompt(); });
        return;
      }
      // Mensagem para a IA: manda na hora, como tarefa nova, sem
      // esperar a resposta anterior terminar. No plano pago, as tarefas
      // rodam juntas; no grátis, uma de cada vez.
      conversar(estado.sessao, t).catch((e) => erro(e.message));
      mostrarPrompt();
    });
    rl.on('close', () => { console.log('\n' + c.roxo('Até mais!')); process.exit(0); });
    rl.prompt();
  }

  if (fundoVivo()) {
    console.log(c.cinza('Já está rodando em segundo plano e ouvindo os comandos da IA.'));
  } else {
    // WebSocket dos comandos em segundo plano (o polling é o fallback).
    manterWsComandos(estado).catch(() => {});
    // Rede de trabalhadores (segundo canal, geral).
    manterWsNdc(estado).catch(() => {});
    await ouvirComandos(estado);
  }
}

// --fundo: deixa um processo rodando sem terminal, só ouvindo a IA.
async function mainFundo() {
  if (fundoVivo()) { console.log('Já está rodando em segundo plano.'); return; }
  // Precisa já estar logado: sem terminal não dá para mostrar o QR Code.
  const sessao = lerJson(ARQ_SESSAO);
  if (!sessao || !sessao.refreshToken) {
    console.log('Primeiro entre com o programa normal (rode kloewa e escaneie o QR Code). Depois rode kloewa --fundo.');
    return;
  }
  try { fs.mkdirSync(PASTA_CASA, { recursive: true }); } catch {}
  const log = fs.openSync(ARQ_LOG_FUNDO, 'a');
  const filho = spawn(process.execPath, [__filename, '--fundo-daemon'], {
    detached: true,
    stdio: ['ignore', log, log]
  });
  filho.unref();
  try { fs.writeFileSync(ARQ_PID_FUNDO, String(filho.pid)); } catch {}
  console.log('Rodando em segundo plano. Pode fechar o terminal que a IA continua ouvindo.');
  console.log('Para parar: kloewa --parar');
}

// Processo em segundo plano: sem mascote, sem banner, sem conversa.
// Só ouve os comandos da IA. Não instala nada e não mostra QR Code:
// sem terminal não dá — quem instala e entra é o programa normal.
async function mainFundoDaemon() {
  // Sem terminal não dá para perguntar: no modo de fundo, os comandos
  // da IA rodam sem pedir permissão (como o --auto). Antes, sem TTY o
  // pedirPermissao negava tudo na hora e a IA só via "autorização
  // negada" — e o usuário nunca via o pedido, porque não há tela.
  AUTO = true;
  // Segura a CPU acordada (Termux): o daemon precisa continuar ouvindo
  // mesmo com o Termux fechado. Solta no --parar.
  segurarAcordado();
  process.on('exit', () => { try { soltarAcordado(); } catch {} });
  const nodeModules = path.join(PASTA_BIB, 'node_modules');
  const prontas = ['qrcode-terminal', 'screenshot-desktop', 'robotjs'].every((b) => fs.existsSync(path.join(nodeModules, b)));
  if (!prontas) {
    console.log('Falta instalar. Rode kloewa uma vez (ele instala) e depois kloewa --fundo.');
    try { fs.unlinkSync(ARQ_PID_FUNDO); } catch {}
    process.exit(1);
  }
  const sessao = lerSessao();
  if (!sessao) {
    console.log('Sem sessão. Rode kloewa uma vez para entrar, depois kloewa --fundo.');
    try { fs.unlinkSync(ARQ_PID_FUNDO); } catch {}
    process.exit(1);
  }
  try { await tokenValido(sessao); } catch {
    console.log('A sessão acabou. Rode kloewa de novo para entrar, depois kloewa --fundo.');
    try { fs.unlinkSync(ARQ_PID_FUNDO); } catch {}
    process.exit(1);
  }
  const estado = { sessao };
  aplicarFuncoes('4');
  await ativarConector(estado.sessao);
  console.log('Kloewa Code IA em segundo plano (pid ' + process.pid + ').');
  // WebSocket dos comandos em segundo plano (o polling é o fallback).
  manterWsComandos(estado).catch(() => {});
  // Rede de trabalhadores (segundo canal, geral).
  manterWsNdc(estado).catch(() => {});
  await ouvirComandos(estado);
}

if (require.main === module) {
  const tarefa = process.argv.includes('--parar') ? (async () => { pararFundo(); })
    : process.argv.includes('--fundo') ? mainFundo
    : EM_SEGUNDO_PLANO ? mainFundoDaemon : main;
  tarefa().catch((e) => {
    console.log('');
    console.log('Erro: ' + (e && e.message ? e.message : e));
    process.exit(1);
  });
}

module.exports = { filtrarBlocos, encurtar, trocarCustomToken, renovarToken, tokenValido, fazerLogin, garantirSessao, buscarComandos, enviarResultado, aplicarFuncoes, escolherFuncoes, executarComando, executarEditarArquivoLocal, executarLerArquivoLocal, executarCriarArquivoLocal, executarCriarPastaLocal, lerTrabalhadorId, manterWsNdc, aoTarefaNdc, NDC_CAPACIDADES, FUNCOES, WORKER, PAGINA_CONTA };
