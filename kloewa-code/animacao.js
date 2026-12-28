// Animação do mascote do Kloewa Code IA (o bichinho azul que pula).
// É o mesmo código que o usuário colou no chat, adaptado como módulo:
// em vez de rodar sozinho para sempre, ele exporta iniciar() e parar().
// O cli.js mostra essa animação enquanto instala as bibliotecas.
// Para testar sozinho, rode: node animacao.js  (Ctrl+C para sair)

const CORES = { 0: '0;0;0', 1: '0;0;255', 2: '75;172;220', 3: '255;255;255' };
const FPS = 3;
const QUADROS = [
  [
    "................",
    "................",
    "................",
    "...0000000000...",
    "..002222222100..",
    ".00222222222100.",
    ".01202022000210.",
    ".01220222303210.",
    ".01202022222210.",
    ".01222222222210.",
    ".00122200222100.",
    "..001222222100..",
    "...0000000000...",
    "................",
    "................",
    "................"
  ],
  [
    "................",
    "................",
    "...0000000000...",
    "..002222222100..",
    ".00222222222100.",
    ".01202022222210.",
    ".01220222000210.",
    ".01202022222210.",
    ".01222222222210.",
    ".00122200222100.",
    "..001222222100..",
    "...0000000000...",
    "................",
    "................",
    "................",
    "................"
  ],
  [
    "................",
    "................",
    "................",
    "...0000000000...",
    "..002222222100..",
    ".00222222222100.",
    ".01202022000210.",
    ".01220222303210.",
    ".01202022222210.",
    ".01222222222210.",
    ".00122200222100.",
    "..001222222100..",
    "...0000000000...",
    "................",
    "................",
    "................"
  ]
];

// Cada pixel vira 2 espaços coloridos; "." é transparente
function desenhar(quadro) {
  return quadro.map((linha) =>
    [...linha].map((p) => (p === '.' ? '  ' : `\x1b[48;2;${CORES[p]}m  \x1b[0m`)).join('')
  ).join('\n');
}

let intervalo = null;
let indice = 0;

// Começa a animação no terminal. Devolve uma função para parar.
// Enquanto anima, o cursor fica escondido e a tela é limpa.
function iniciar() {
  if (intervalo) return parar;
  process.stdout.write('\x1b[?25l\x1b[2J'); // esconde o cursor e limpa a tela
  const tick = () => {
    process.stdout.write('\x1b[H' + desenhar(QUADROS[indice]));
    indice = (indice + 1) % QUADROS.length;
  };
  tick();
  intervalo = setInterval(tick, 1000 / FPS);
  return parar;
}

// Para a animação e restaura o terminal (cursor de volta, cor normal).
function parar() {
  if (intervalo) {
    clearInterval(intervalo);
    intervalo = null;
  }
  process.stdout.write('\x1b[0m\x1b[?25h\n'); // restaura o terminal
}


// ---------- olhos e boca ----------
// O rosto do mascote: parado, ele fica de olho fechado. Falando, ele abre
// os olhos e mexe SÓ a boca (o corpo não pula).
const BASE = QUADROS[0]; // quadro de descanso (sem pular)

// Olhos: cada olho ocupa as linhas 6-8. Fechado vira um traço na linha 7.
function comOlhos(quadro, abertos) {
  if (abertos) return quadro; // olho aberto = o desenho original
  const q = quadro.map((l) => [...l]);
  const regioes = [[4, 6], [9, 11]]; // colunas de cada olho
  for (const [c0, c1] of regioes) {
    for (let r = 6; r <= 8; r++) {
      for (let c = c0; c <= c1; c++) q[r][c] = '2';
    }
    for (let c = c0; c <= c1; c++) q[7][c] = '0'; // olho fechado: traço
  }
  return q.map((l) => l.join(''));
}

// Boca: fechada é o par na linha 10; aberta desce para a linha 11.
function comBoca(quadro, aberta) {
  const q = quadro.map((l) => [...l]);
  q[10][7] = '0'; q[10][8] = '0';
  q[11][7] = aberta ? '0' : '2';
  q[11][8] = aberta ? '0' : '2';
  return q.map((l) => l.join(''));
}

function quadroCom(olhosAbertos, bocaAberta) {
  return comBoca(comOlhos(BASE, olhosAbertos), bocaAberta);
}

// Rosto compacto (só a cabeça, linhas 3-12) para mostrar na conversa.
const ALTURA_ROSTO = 10;
function desenharRosto(olhosAbertos, bocaAberta) {
  return desenhar(quadroCom(olhosAbertos, bocaAberta).slice(3, 13));
}

// Animação falando (tela cheia): olho aberto, só a boca mexendo.
// Devolve uma função para parar.
let intervaloFala = null;
function iniciarFala() {
  if (intervaloFala) return () => pararFala();
  process.stdout.write('\x1b[?25l\x1b[2J');
  let boca = false;
  const tick = () => {
    boca = !boca;
    process.stdout.write('\x1b[H' + desenhar(quadroCom(true, boca)));
  };
  tick();
  intervaloFala = setInterval(tick, 1000 / 4);
  return () => pararFala();
}
function pararFala() {
  if (intervaloFala) {
    clearInterval(intervaloFala);
    intervaloFala = null;
  }
  process.stdout.write('\x1b[0m\x1b[?25h\n');
}

module.exports = { iniciar, parar, desenhar, QUADROS, FPS, quadroCom, desenharRosto, ALTURA_ROSTO, iniciarFala, pararFala };

// Se rodar direto (node animacao.js), anima até o Ctrl+C, como o original.
if (require.main === module) {
  iniciar();
  process.on('SIGINT', () => {
    parar();
    process.exit();
  });
}
