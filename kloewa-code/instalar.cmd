@echo off
REM ============================================================
REM  Kloewa Code IA - instalar no Windows
REM  Baixa o programa do GitHub e abre ele.
REM
REM  Uso: cole no terminal e aperte Enter.
REM    curl -sL https://raw.githubusercontent.com/Alexandre7888/alexandre7888.github.io/main/kloewa-code/instalar.cmd -o instalar.cmd && instalar.cmd
REM ============================================================
setlocal
set BASE=https://raw.githubusercontent.com/Alexandre7888/alexandre7888.github.io/main/kloewa-code

echo Baixando o Kloewa Code IA...

if not exist kloewa-code mkdir kloewa-code
if not exist kloewa-code\bibliotecas mkdir kloewa-code\bibliotecas
cd kloewa-code

curl -sL %BASE%/cli.js -o cli.js
curl -sL %BASE%/animacao.js -o animacao.js
curl -sL %BASE%/package.json -o package.json
curl -sL %BASE%/start.cmd -o start.cmd
curl -sL %BASE%/kloewa.cmd -o kloewa.cmd
curl -sL %BASE%/bibliotecas/package.json -o bibliotecas\package.json

if not exist cli.js (
  echo Não consegui baixar. Veja se tem internet e tente de novo.
  pause
  exit /b 1
)
if not exist package.json (
  echo Não consegui baixar. Veja se tem internet e tente de novo.
  pause
  exit /b 1
)
if not exist start.cmd (
  echo Não consegui baixar. Veja se tem internet e tente de novo.
  pause
  exit /b 1
)

REM Guarda onde o programa está (o comando kloewa usa para achar o cli.js)
if not exist "%USERPROFILE%\.kloewa-code" mkdir "%USERPROFILE%\.kloewa-code"
> "%USERPROFILE%\.kloewa-code\instalacao.json" echo {"caminho": "%CD%"}

REM Coloca a pasta no PATH do usuário (só se ainda não estiver lá)
echo %PATH% | find /i "%CD%" >nul
if errorlevel 1 (
  setx PATH "%PATH%;%CD%" >nul
  echo A pasta foi adicionada ao PATH. Feche e abra o terminal de novo para usar kloewa de qualquer pasta.
)

REM Abre o programa: o comando kloewa, se der; senão, o start.cmd.
if exist kloewa.cmd (
  call kloewa.cmd
) else (
  call start.cmd
)
endlocal
