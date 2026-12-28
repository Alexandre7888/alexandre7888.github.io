// ============================================================
// Kloewa Code IA — CLI de terminal
// ============================================================
// O que é: conecta o seu computador ao Kloewa Code IA.
// A inteligência artificial manda comandos (print da tela, clique,
// escrever texto, rodar comando/build) e este CLI executa aqui.
//
// Como usar:
//   No terminal, de qualquer pasta: kloewa
//   (ou: kloewa --auto — pula o menu e usa a escolha guardada)
//   Windows:  clique duas vezes em start.cmd
//   Linux/Mac: ./start.sh   (primeira vez: chmod +x start.sh)
//   Ou direto: node cli.js
//
// Precisa de Node.js 18 ou mais novo (para o fetch embutido).
// Na primeira vez, ele instala as bibliotecas da pasta bibliotecas/
// e mostra a animação do mascote enquanto instala.
//
// Login: ele pede um código ao Worker, mostra o QR Code e o link
// (igual ao QR Code da página de login do site). Você escaneia o QR
// ou clica no link, confirma no celular, e o CLI fica conectado.
// O login fica guardado em ~/.kloewa-code/.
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
const { exec, spawn } = require('child_process');
const { createRequire } = require('module');
const readline = require('readline');

// --auto: pula o menu de funções e usa a escolha guardada (ou Tudo).
const MODO_AUTO = process.argv.slice(2).includes('--auto');

// ---------- URLs do Kloewa ----------
// O login é igual ao QR Code da página de login do site (auth.html):
// o programa pede um código ao Worker, mostra o QR Code e o link, e
// você confirma no celular (já logado no Kloewa).
const WORKER = 'https://proud-flower-677b.braatzjunioralexandre5.workers.dev';
const PAGINA_CONTA = 'https://kloewa.ooguy.com/account/';
// Chave pública do Firebase do Kloewa (a mesma da página de login).
// Não é segredo: é a chave pública do app, igual à do site.
const FIREBASE_API_KEY = 'AIzaSyDon4WbCbe4kCkUq-OdLBRhzhMaUObbAfo';

// ---------- Caminhos de arquivos ----------
const PASTA_CLI = __dirname; // pasta onde está este cli.js (kloewa-code/)
const PASTA_BIB = path.join(PASTA_CLI, 'bibliotecas');
const PASTA_CASA = path.join(os.homedir(), '.kloewa-code');
const ARQ_SESSAO = path.join(PASTA_CASA, 'sessao.json'); // login do Firebase (token + refresh)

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
catch (e) { console.log('O QR Code não apareceu. Rode o start.cmd / start.sh de novo.'); }

try { screenshot = requireBib('screenshot-desktop'); }
catch (e) { console.log('O print da tela não vai funcionar agora.'); }

try { robot = requireBib('robotjs'); }
catch (e) {
  // Não trava o CLI: só os comandos de clique e de escrever ficam indisponíveis.
  console.log('Clicar e escrever na tela não vão funcionar agora.');
}

// A animação do mascote (o bichinho azul que pula)
const animacao = require('./animacao.js');

// ---------- Pequenos ajudantes ----------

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

// ---------- Sessão (login do Firebase) ----------

function lerSessao() {
  const s = lerJson(ARQ_SESSAO);
  if (!s || !s.refreshToken) return null;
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

  console.log('Instalando o Kloewa Code IA...');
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
    console.log('Não consegui instalar. Tente rodar o start.cmd / start.sh de novo.');
    throw new Error('Falha ao instalar.');
  }
  console.log('Pronto.');
}

// ---------- Autenticação (QR Code, igual ao login do site) ----------
// O site mostra um QR Code na página de login: você escaneia com o
// celular (já logado no Kloewa) e o computador entra sozinho.
// Aqui é igual: o programa pede um código ao Worker, mostra o QR Code
// e o link no terminal, e espera você confirmar no celular.

// Troca o customToken (que vem do QR Code) por um token de login do Firebase.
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

// Renova o token de login usando o refresh guardado.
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

// Devolve um token de login válido (renova se estiver perto de vencer).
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

// Faz o login pelo QR Code: pede o código ao Worker, mostra o QR e o
// link, espera você confirmar no celular e guarda a sessão.
// Se o código vencer antes de você confirmar, gera outro sozinho.
async function fazerLogin() {
  console.log('');
  console.log('--- Entrar no Kloewa ---');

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
            console.log('\x1b[1m\x1b[36m' + urlQr + '\x1b[0m');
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

// Garante uma sessão válida: usa a guardada (renova se precisar),
// ou faz o login por QR Code se não tiver nenhuma.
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
// Se o tipo não foi escolhido no menu, devolve um erro explicando
// (a IA avisa você e diz como ligar).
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
    case 'run': return executarRun(cmd);
    default: return { ok: false, mensagem: 'Tipo de comando desconhecido: ' + cmd.tipo };
  }
}

// ---------- Falar com o Worker (comandos da IA) ----------

// Busca os comandos pendentes (GET /api/code/comandos).
// Usa o token de login do Firebase (o mesmo do site).
async function buscarComandos(sessao) {
  let token;
  try { token = await tokenValido(sessao); } catch { throw new Error('nao-autorizado'); }
  const { status, corpo } = await chamarWorker('/api/code/comandos', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  if (status === 401 || status === 403) throw new Error('nao-autorizado');
  if (status !== 200 || !corpo) return [];
  // O Worker pode devolver a lista direto ou dentro de { comandos: [...] }.
  if (Array.isArray(corpo)) return corpo;
  if (Array.isArray(corpo.comandos)) return corpo.comandos;
  return [];
}

// Manda o resultado de um comando (POST /api/code/comandos/<id>/resultado).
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

// ---------- O que o programa vai fazer (menu depois do login) ----------
// Depois de entrar, você escolhe o que o programa deixa a IA fazer
// aqui: compartilhar a tela, fazer builds, fazer aplicativos, ou tudo.
// A escolha fica guardada e vale da próxima vez também (é só apertar
// Enter para manter).
const ARQ_FUNCOES = path.join(PASTA_CASA, 'funcoes.json');
const FUNCOES = {
  '1': { nome: 'Compartilhar a tela', tipos: ['screenshot', 'click', 'type'] },
  '2': { nome: 'Fazer builds', tipos: ['run'] },
  '3': { nome: 'Fazer aplicativos', tipos: ['run', 'screenshot'] },
  '4': { nome: 'Tudo', tipos: ['screenshot', 'click', 'type', 'run'] }
};
const TIPO_INFO = {
  screenshot: { nome: 'o print da tela', opcoes: "'Compartilhar a tela', 'Fazer aplicativos' ou 'Tudo'" },
  click: { nome: 'clicar na tela', opcoes: "'Compartilhar a tela' ou 'Tudo'" },
  type: { nome: 'escrever na tela', opcoes: "'Compartilhar a tela' ou 'Tudo'" },
  run: { nome: 'rodar comandos', opcoes: "'Fazer builds', 'Fazer aplicativos' ou 'Tudo'" }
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
  const salvo = lerJson(ARQ_FUNCOES);
  const padrao = (salvo && FUNCOES[salvo.escolha]) ? salvo.escolha : '4';
  if (MODO_AUTO) {
    aplicarFuncoes(padrao);
    console.log('Automático: ' + FUNCOES[padrao].nome + '.');
    return padrao;
  }
  console.log('');
  console.log('O que você quer que eu faça aqui?');
  console.log('  1) Compartilhar a tela — a IA vê a tela, clica e escreve');
  console.log('  2) Fazer builds — a IA roda comandos e builds (recomendado no celular)');
  console.log('  3) Fazer aplicativos — a IA cria aplicativos');
  console.log('  4) Tudo — tela, builds e aplicativos');
  console.log('');
  const resp = await pergunta('Escolha um número (1-4) ou aperte Enter para manter [' + FUNCOES[padrao].nome + ']: ');
  const escolha = aplicarFuncoes(FUNCOES[resp] ? resp : padrao);
  console.log('Ok: ' + FUNCOES[escolha].nome + '.');
  return escolha;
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

  // 2) Login (ou sessão guardada). Não precisa de código: é só
  // escanear o QR Code e entrar com o Google na página.
  let sessao = await garantirSessao();

  // 3) Escolhe o que o programa vai fazer aqui.
  await escolherFuncoes();

  // 4) Fica conectado: pergunta de tempos em tempos se há comandos.
  console.log('');
  console.log('Conectado (' + FUNCOES[FUNCAO_ESCOLHIDA].nome + '). Aguardando comandos da IA...');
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
        // O login não vale mais: pede para entrar de novo por QR Code.
        console.log('Preciso que você entre de novo.');
        apagarArquivo(ARQ_SESSAO);
        sessao = await fazerLogin();
        console.log('Conectado de novo. Aguardando comandos...');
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
module.exports = { trocarCustomToken, renovarToken, tokenValido, fazerLogin, garantirSessao, buscarComandos, enviarResultado, aplicarFuncoes, escolherFuncoes, executarComando, FUNCOES, WORKER, PAGINA_CONTA };
