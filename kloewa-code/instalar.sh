#!/bin/sh
# ============================================================
#  Kloewa Code IA - instalar no Linux/Mac (e no Android, pelo Termux)
#  Baixa o programa do GitHub e abre ele.
#
#  Uso: cole no terminal e aperte Enter.
#    curl -sL https://raw.githubusercontent.com/Alexandre7888/alexandre7888.github.io/main/kloewa-code/instalar.sh -o instalar.sh && chmod +x instalar.sh && ./instalar.sh
# ============================================================

BASE="https://raw.githubusercontent.com/Alexandre7888/alexandre7888.github.io/main/kloewa-code"

echo "Baixando o Kloewa Code IA..."

mkdir -p kloewa-code/bibliotecas
cd kloewa-code || exit 1

baixar() {
  # $1 = arquivo no GitHub, $2 = onde salvar
  if command -v curl >/dev/null 2>&1; then
    curl -sL "$BASE/$1" -o "$2"
  else
    wget -q "$BASE/$1" -O "$2"
  fi
}

baixar cli.js cli.js
baixar animacao.js animacao.js
baixar package.json package.json
baixar start.sh start.sh
baixar bibliotecas/package.json bibliotecas/package.json

# confere se baixou
if [ ! -s cli.js ] || [ ! -s package.json ] || [ ! -s start.sh ]; then
  echo "Não consegui baixar. Veja se tem internet e tente de novo."
  exit 1
fi

chmod +x start.sh
./start.sh
