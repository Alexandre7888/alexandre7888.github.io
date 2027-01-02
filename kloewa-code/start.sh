#!/bin/sh
# ============================================================
#  Kloewa Code IA - iniciar no Linux/Mac
#  Primeira vez: chmod +x start.sh
#  Depois: ./start.sh
#
#  Jeito recomendado: depois de instalar, é só digitar "kloewa"
#  no terminal, de qualquer pasta (ou "kloewa --auto" para pular
#  o menu). Este start.sh também funciona, e os argumentos
#  (como --auto) passam para o CLI.
#
#  O que ele faz:
#    1) Acha o Node.js: primeiro o que veio junto com o Kloewa
#       (pasta node/ ao lado deste arquivo), senão o do sistema.
#    2) Roda o CLI (node cli.js).
#
#  A instalação das bibliotecas e a animação do mascote ficam
#  dentro do cli.js (função garantirBibliotecas): na primeira
#  vez ele instala as bibliotecas da pasta bibliotecas/ e mostra
#  o mascote pulando enquanto instala. Assim o start.cmd
#  (Windows) e este start.sh usam o MESMO cli.js, e atualizar
#  um só atualiza os dois.
#
#  No Linux, o print da tela precisa do ImageMagick:
#    sudo apt install imagemagick
#  (No Windows e no Mac não precisa de nada a mais.)
# ============================================================

# Vai para a pasta onde está este start.sh (kloewa-code/)
cd "$(dirname "$0")" || exit 1

echo "=============================================="
echo "  Kloewa Code IA - terminal"
echo "=============================================="
echo ""

# 1) Acha o Node.js: primeiro o que veio junto, senão o do sistema.
PASTA=$(cd "$(dirname "$0")" && pwd)
NODE_EXE=""
if [ -x "$PASTA/node/bin/node" ]; then
  NODE_EXE="$PASTA/node/bin/node"
elif command -v node >/dev/null 2>&1; then
  V=$(node -v 2>/dev/null | sed 's/^v//')
  MAIOR=${V%%.*}
  case "$MAIOR" in ''|*[!0-9]*) MAIOR=0 ;; esac
  if [ "$MAIOR" -ge 18 ]; then
    NODE_EXE="node"
  fi
fi
if [ -z "$NODE_EXE" ]; then
  echo "Não achei o Node.js."
  echo "Reinstale com o comando da documentação e tente de novo."
  echo ""
  exit 1
fi

# Avisa sobre o ImageMagick no Linux (só para o print da tela).
if [ "$(uname)" = "Linux" ]; then
  if ! command -v convert >/dev/null 2>&1 && ! command -v import >/dev/null 2>&1; then
    echo "Aviso: para o print da tela no Linux, instale o ImageMagick:"
    echo "  sudo apt install imagemagick"
    echo "(O resto funciona sem ele.)"
    echo ""
  fi
fi

# 2) Roda o CLI (o único Node.js; o start.cmd roda o mesmo).
#    Na primeira vez ele instala as bibliotecas e mostra o mascote.
#    Os argumentos passam para o CLI (ex.: ./start.sh --auto).
"$NODE_EXE" cli.js "$@"
