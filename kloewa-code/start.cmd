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
REM    1) Acha o Node.js: primeiro o que veio junto com o Kloewa
REM       (pasta node\ ao lado deste arquivo), senão o do sistema.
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

REM 1) Acha o Node.js: primeiro o que veio junto, senão o do sistema.
if exist "%~dp0node\node.exe" (
  set "NODE_EXE=%~dp0node\node.exe"
  goto RODAR
)
where node >nul 2>&1
if errorlevel 1 (
  echo Nao achei o Node.js instalado.
  echo Reinstale com o comando da documentação e tente de novo.
  echo.
  pause
  exit /b 1
)
for /f "tokens=*" %%v in ('node -v') do set "VERSAO_NODE=%%v"
set "VERSAO_NUM=%VERSAO_NODE:~1%"
for /f "tokens=1 delims=." %%m in ("%VERSAO_NUM%") do set "MAIOR=%%m"
if %MAIOR% LSS 18 (
  echo O Node.js instalado é muito antigo (versão %VERSAO_NODE%). Precisa do 18 ou mais novo.
  echo Baixe em https://nodejs.org e rode de novo.
  echo.
  pause
  exit /b 1
)
set "NODE_EXE=node"

:RODAR
REM 2) Roda o CLI (o unico Node.js; o start.sh roda o mesmo).
REM    Na primeira vez ele instala as bibliotecas e mostra o mascote.
REM    Os argumentos passam para o CLI (ex.: start.cmd --auto).
"%NODE_EXE%" cli.js %*

REM Se o CLI sair com erro, nao fecha a janela na hora.
if errorlevel 1 (
  echo.
  pause
)
endlocal
