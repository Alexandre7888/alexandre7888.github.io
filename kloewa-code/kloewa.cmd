@echo off
REM ============================================================
REM  Kloewa Code IA - comando "kloewa" (Windows)
REM
REM  Uso: kloewa [--auto]
REM    kloewa        abre o CLI e mostra o menu de funções
REM    kloewa --auto pula o menu e usa a escolha guardada
REM
REM  Pode rodar de qualquer pasta: ele mesmo acha onde está o
REM  cli.js, acha o Node.js (primeiro o que veio junto com o
REM  Kloewa, senão o do sistema), verifica o ambiente e, se der
REM  um erro que dá para corrigir, tenta corrigir e roda de novo.
REM
REM  Ele nunca apaga nem mexe na sessão, nas configurações ou
REM  em arquivos pessoais (só guarda onde está o programa).
REM ============================================================
chcp 65001 >nul 2>&1
setlocal
set "BASE_RAW=https://raw.githubusercontent.com/Alexandre7888/alexandre7888.github.io/main/kloewa-code"
set "ARQ_LOCAL=%USERPROFILE%\.kloewa-code\instalacao.json"
set "MAX_TENTATIVAS=3"
set "TENTATIVA=1"
set "IGNORAR="
set "CLI_JS="
set "ULTIMO_ERRO="
set "NODE_EXE="

echo ==============================================
echo   Kloewa Code IA - terminal
echo ==============================================
echo.

:RODAR
REM 1) Acha o cli.js
call :LOCALIZAR_CLI
if not defined CLI_JS (
  if %TENTATIVA% GTR 1 (
    echo.
    echo Não consegui abrir o programa.
    if defined ULTIMO_ERRO echo Último erro: %ULTIMO_ERRO%
    echo Reinstale com o comando da documentação e tente de novo.
    echo.
    exit /b 1
  )
  echo Não achei o programa (cli.js) em nenhum lugar.
  echo Baixe de novo com o comando de instalação da documentação
  echo e tente outra vez.
  echo.
  exit /b 1
)

REM 2) Guarda o lugar certo (corrige a referência guardada, se mudou)
for %%p in ("%CLI_JS%") do set "PASTA_CLI=%%~dp%%p"
if "%PASTA_CLI:~-1%"=="\" set "PASTA_CLI=%PASTA_CLI:~0,-1%"
call :GUARDAR_LOCAL "%PASTA_CLI%"

REM 3) Confere os arquivos essenciais
call :CONFERIR_ARQUIVOS "%PASTA_CLI%"
if errorlevel 1 exit /b 1

REM 4) Acha o Node.js: primeiro o que veio junto com o Kloewa
REM    (pasta node\ ao lado do cli.js), senão o do sistema.
call :RESOLVER_NODE "%PASTA_CLI%"
if not defined NODE_EXE exit /b 1

REM 5) Roda o CLI (passa todos os argumentos)
set "ERRO_TMP=%TEMP%\kloewa-erro.txt"
"%NODE_EXE%" "%CLI_JS%" %* 2> "%ERRO_TMP%"
set "CODIGO=%ERRORLEVEL%"
if %CODIGO% EQU 0 (
  del "%ERRO_TMP%" >nul 2>&1
  exit /b 0
)

REM Falhou: foi "Cannot find module"? O caminho guardado pode estar
REM errado — procura o cli.js de novo e tenta outra vez.
findstr /c:"Cannot find module" "%ERRO_TMP%" >nul 2>&1
if errorlevel 1 goto OUTRO_ERRO
for /f "delims=" %%l in ('findstr /c:"Cannot find module" "%ERRO_TMP%"') do set "ULTIMO_ERRO=%%l"
echo O caminho guardado estava errado. Procurando o programa de novo... (tentativa %TENTATIVA% de %MAX_TENTATIVAS%)
set "IGNORAR=%CLI_JS%"
del "%ERRO_TMP%" >nul 2>&1
set /a TENTATIVA+=1
if %TENTATIVA% LEQ %MAX_TENTATIVAS% goto RODAR
echo.
echo Tentei %MAX_TENTATIVAS% vezes e não consegui abrir o programa.
echo Reinstale com o comando da documentação e tente de novo.
echo.
exit /b 1

:OUTRO_ERRO
REM Outro erro: mostra a última linha e sai com o mesmo código.
for /f "delims=" %%l in ('type "%ERRO_TMP%"') do set "ULTIMO_ERRO=%%l"
echo.
echo O programa parou com um erro.
if defined ULTIMO_ERRO echo %ULTIMO_ERRO%
echo Tente rodar kloewa de novo. Se continuar, reinstale com o comando da documentação.
del "%ERRO_TMP%" >nul 2>&1
exit /b %CODIGO%

REM ============================================================
REM  Sub-rotinas
REM ============================================================

:RESOLVER_NODE
REM %1 = pasta do kloewa-code
REM Devolve NODE_EXE: o Node que veio junto (node\node.exe) ou o do sistema.
set "NODE_EXE="
if exist "%~1\node\node.exe" (
  set "NODE_EXE=%~1\node\node.exe"
  exit /b 0
)
where node >nul 2>&1
if errorlevel 1 (
  echo Não achei o Node.js.
  echo Reinstale com o comando da documentação e tente de novo.
  echo.
  exit /b 1
)
for /f "tokens=*" %%v in ('node -v') do set "VERSAO_NODE=%%v"
set "VERSAO_NUM=%VERSAO_NODE:~1%"
for /f "tokens=1 delims=." %%m in ("%VERSAO_NUM%") do set "MAIOR=%%m"
if %MAIOR% LSS 18 (
  echo O Node.js instalado é muito antigo (versão %VERSAO_NODE%). Precisa do 18 ou mais novo.
  echo Baixe em https://nodejs.org e rode kloewa de novo.
  echo.
  exit /b 1
)
set "NODE_EXE=node"
exit /b 0

:LOCALIZAR_CLI
set "CLI_JS="
REM (a) lugar guardado
if exist "%ARQ_LOCAL%" (
  call :LER_LOCAL_GUARDADO
  if defined CAMINHO_GUARDADO (
    if exist "%CAMINHO_GUARDADO%\cli.js" (
      if /i not "%CAMINHO_GUARDADO%\cli.js"=="%IGNORAR%" (
        set "CLI_JS=%CAMINHO_GUARDADO%\cli.js"
        exit /b 0
      )
    )
  )
)
REM (b) pasta deste comando
if exist "%~dp0cli.js" (
  if /i not "%~dp0cli.js"=="%IGNORAR%" (
    set "CLI_JS=%~dp0cli.js"
    exit /b 0
  )
)
REM (c) %USERPROFILE%\kloewa-code\cli.js
if exist "%USERPROFILE%\kloewa-code\cli.js" (
  if /i not "%USERPROFILE%\kloewa-code\cli.js"=="%IGNORAR%" (
    set "CLI_JS=%USERPROFILE%\kloewa-code\cli.js"
    exit /b 0
  )
)
REM (d) .\kloewa-code\cli.js
if exist ".\kloewa-code\cli.js" (
  if /i not "%CD%\kloewa-code\cli.js"=="%IGNORAR%" (
    set "CLI_JS=%CD%\kloewa-code\cli.js"
    exit /b 0
  )
)
exit /b 0

:LER_LOCAL_GUARDADO
set "CAMINHO_GUARDADO="
set "VALOR="
for /f "tokens=2* delims=:" %%a in ('type "%ARQ_LOCAL%" ^| findstr /c:"caminho"') do set "VALOR=%%a:%%b"
if not defined VALOR exit /b 0
set VALOR=%VALOR:"=%
set VALOR=%VALOR:}=%
for /f "tokens=*" %%s in ("%VALOR%") do set "CAMINHO_GUARDADO=%%s"
exit /b 0

:GUARDAR_LOCAL
REM %1 = pasta do kloewa-code
if not exist "%USERPROFILE%\.kloewa-code" mkdir "%USERPROFILE%\.kloewa-code"
> "%ARQ_LOCAL%" echo {"caminho": "%~1"}
exit /b 0

:CONFERIR_ARQUIVOS
REM %1 = pasta do kloewa-code
if not exist "%~1\cli.js" goto BAIXAR_FALTA
if not exist "%~1\package.json" goto BAIXAR_FALTA
if not exist "%~1\animacao.js" goto BAIXAR_FALTA
if not exist "%~1\bibliotecas\package.json" goto BAIXAR_FALTA
exit /b 0

:BAIXAR_FALTA
echo Falta um arquivo essencial. Baixando de novo...
if not exist "%~1\bibliotecas" mkdir "%~1\bibliotecas"
if not exist "%~1\cli.js" curl -sL "%BASE_RAW%/cli.js" -o "%~1\cli.js"
if not exist "%~1\package.json" curl -sL "%BASE_RAW%/package.json" -o "%~1\package.json"
if not exist "%~1\animacao.js" curl -sL "%BASE_RAW%/animacao.js" -o "%~1\animacao.js"
if not exist "%~1\bibliotecas\package.json" curl -sL "%BASE_RAW%/bibliotecas/package.json" -o "%~1\bibliotecas\package.json"
if not exist "%~1\cli.js" goto FALHA_BAIXAR
if not exist "%~1\package.json" goto FALHA_BAIXAR
if not exist "%~1\animacao.js" goto FALHA_BAIXAR
if not exist "%~1\bibliotecas\package.json" goto FALHA_BAIXAR
exit /b 0

:FALHA_BAIXAR
echo Não consegui baixar os arquivos. Veja se tem internet e tente de novo.
echo.
exit /b 1
