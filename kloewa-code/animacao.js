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

module.exports = { iniciar, parar, desenhar, QUADROS, FPS };

// Se rodar direto (node animacao.js), anima até o Ctrl+C, como o original.
if (require.main === module) {
  iniciar();
  process.on('SIGINT', () => {
    parar();
    process.exit();
  });
}
