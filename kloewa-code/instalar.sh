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
baixar kloewa kloewa
baixar kloewa.cmd kloewa.cmd
baixar bibliotecas/package.json bibliotecas/package.json

# confere se baixou
if [ ! -s cli.js ] || [ ! -s package.json ] || [ ! -s start.sh ]; then
  echo "Não consegui baixar. Veja se tem internet e tente de novo."
  exit 1
fi

# Baixa o Node.js junto (só se não tiver um Node.js 18 ou mais novo no sistema)
NODE_OK=0
if command -v node >/dev/null 2>&1; then
  V=$(node -v 2>/dev/null | sed 's/^v//')
  MAIOR=${V%%.*}
  case "$MAIOR" in ''|*[!0-9]*) MAIOR=0 ;; esac
  [ "$MAIOR" -ge 18 ] && NODE_OK=1
fi
if [ "$NODE_OK" -eq 0 ]; then
  echo "Baixando o Node.js (vem junto com o Kloewa)..."
  if [ -n "$PREFIX" ]; then
    # Termux (Android): instala pelo gerenciador de pacotes
    pkg install nodejs -y >/dev/null 2>&1
    command -v node >/dev/null 2>&1 && NODE_OK=1
  else
    SO=$(uname -s)
    ARQ=$(uname -m)
    case "$SO" in
      Darwin) PLAT="darwin" ;;
      *) PLAT="linux" ;;
    esac
    case "$ARQ" in
      arm64|aarch64) ARCH="arm64" ;;
      *) ARCH="x64" ;;
    esac
    if [ "$PLAT" = "darwin" ]; then
      URL_NODE="https://nodejs.org/dist/v26.15.1/node-v26.15.1-darwin-$ARCH.tar.gz"
    else
      URL_NODE="https://nodejs.org/dist/v26.15.1/node-v26.15.1-linux-$ARCH.tar.xz"
    fi
    if command -v curl >/dev/null 2>&1; then
      curl -sL "$URL_NODE" -o node.tar
    else
      wget -q "$URL_NODE" -O node.tar
    fi
    if [ ! -s node.tar ]; then
      echo "Não consegui baixar o Node.js. Veja se tem internet e tente de novo."
      exit 1
    fi
    rm -rf node-v26.15.1-* node
    tar -xf node.tar 2>/dev/null
    rm -f node.tar
    DIR_NODE=$(ls -d node-v26.15.1-* 2>/dev/null | head -n 1)
    if [ -n "$DIR_NODE" ]; then
      mv "$DIR_NODE" node
    fi
    [ -x node/bin/node ] || {
      echo "Não consegui instalar o Node.js. Veja se tem internet e tente de novo."
      exit 1
    }
  fi
  if [ "$NODE_OK" -eq 0 ] && ! command -v node >/dev/null 2>&1 && [ ! -x node/bin/node ]; then
    echo "Não consegui instalar o Node.js. Veja se tem internet e tente de novo."
    exit 1
  fi
fi

chmod +x start.sh
chmod +x kloewa 2>/dev/null

# Guarda onde o programa está (o comando kloewa usa para achar o cli.js)
DIR_INSTALADO=$(pwd)
mkdir -p "$HOME/.kloewa-code" 2>/dev/null
printf '{"caminho": "%s"}\n' "$DIR_INSTALADO" > "$HOME/.kloewa-code/instalacao.json" 2>/dev/null

# Instala o comando "kloewa" para rodar de qualquer pasta
if [ -d "$PREFIX/bin" ]; then
  BIN_DIR="$PREFIX/bin"
else
  BIN_DIR="$HOME/.local/bin"
  mkdir -p "$BIN_DIR"
fi
INSTALADO=""
if [ -s kloewa ]; then
  cp kloewa "$BIN_DIR/kloewa" 2>/dev/null && chmod +x "$BIN_DIR/kloewa" 2>/dev/null
  [ -x "$BIN_DIR/kloewa" ] && INSTALADO="$BIN_DIR/kloewa"
fi

if [ -n "$INSTALADO" ]; then
  # Avisa se a pasta não está no PATH (para abrir outro terminal)
  case ":$PATH:" in
    *":$BIN_DIR:"*) ;;
    *)
      LINHA="export PATH=\"$BIN_DIR:\$PATH\""
      for RC in "$HOME/.bashrc" "$HOME/.profile"; do
        grep -qxF "$LINHA" "$RC" 2>/dev/null || echo "$LINHA" >> "$RC" 2>/dev/null
      done
      [ -f "$HOME/.zshrc" ] && { grep -qxF "$LINHA" "$HOME/.zshrc" 2>/dev/null || echo "$LINHA" >> "$HOME/.zshrc" 2>/dev/null; }
      echo "O comando kloewa foi instalado. Feche e abra o terminal de novo (ou rode: $LINHA) para usar kloewa de qualquer pasta."
      ;;
  esac
else
  echo "Não consegui instalar o comando kloewa, mas o start.sh continua funcionando."
fi

# Abre o programa: o comando kloewa, se estiver no PATH; senão, o start.sh.
if command -v kloewa >/dev/null 2>&1; then
  kloewa
elif [ -n "$INSTALADO" ]; then
  "$INSTALADO"
else
  ./start.sh
fi
