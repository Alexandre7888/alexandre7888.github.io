@echo off
REM ============================================================
REM  Kloewa Code IA - iniciar no Windows
REM  Clique duas vezes neste arquivo (start.cmd).
REM
REM  Jeito recomendado: depois de instalar, é só digitar "kloewa"
REM  no terminal, de qualquer pasta (ou "kloewa --auto" para pular
REM  o menu). Este start.cmd também funciona, e os argumentos
REM  (como --auto) passam para o CLI.
REM
REM  O que ele faz:
REM    1) Verifica se o Node.js existe (precisa do 18 ou mais novo).
REM    2) Roda o CLI (node cli.js).
REM
REM  A instalação das bibliotecas e a animação do mascote ficam
REM  dentro do cli.js (função garantirBibliotecas): na primeira
REM  vez ele instala as bibliotecas da pasta bibliotecas/ e mostra
REM  o mascote pulando enquanto instala. Assim o start.sh
REM  (Linux/Mac) e este start.cmd usam o MESMO cli.js, e atualizar
REM  um só atualiza os dois.
REM ============================================================
setlocal
cd /d "%~dp0"

echo ==============================================
echo   Kloewa Code IA - terminal
echo ==============================================
echo.

REM 1) Verifica se o Node.js existe
where node >nul 2>&1
if errorlevel 1 (
  echo Nao achei o Node.js instalado.
  echo Baixe o Node.js 18 ou mais novo em https://nodejs.org
  echo Depois clique duas vezes aqui de novo.
  echo.
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set VERSAO_NODE=%%v
echo Node.js %VERSAO_NODE% encontrado.
echo.

REM 2) Roda o CLI (o unico Node.js; o start.sh roda o mesmo).
REM    Na primeira vez ele instala as bibliotecas e mostra o mascote.
REM    Os argumentos passam para o CLI (ex.: start.cmd --auto).
node cli.js %*

REM Se o CLI sair com erro, nao fecha a janela na hora.
if errorlevel 1 (
  echo.
  pause
)
endlocal
