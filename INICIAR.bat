@echo off
rem ====================================================================
rem  English Easy - doble clic aqui para usar la app.
rem  1) Busca Node.js (instalado o portable). Si no hay, descarga una
rem     version portable en la carpeta .herramientas (sin instalar nada
rem     en Windows) y verifica su huella SHA-256 antes de usarla.
rem  2) Ejecuta scripts\iniciar.mjs, que hace todo lo demas.
rem  Se usan curl, tar y certutil de Windows con su ruta completa para no
rem  confundirlos con otros programas del mismo nombre (por ejemplo, los de Git).
rem ====================================================================
setlocal
chcp 65001 >nul
title English Easy
cd /d "%~dp0"

set "NODE_VERSION=v24.22.0"
set "NODE_SHA256=f9683a19877e12a9b167305c8db71040d812876359de21f0d2e97c3f321f80c3"
set "HERRAMIENTAS=%~dp0.herramientas"
set "NODE_PORTABLE=%HERRAMIENTAS%\node-%NODE_VERSION%-win-x64\node.exe"
set "NODE_EXE="

rem --- 1) Node.js instalado en la computadora (version 22 o mayor) ---
for /f "delims=" %%i in ('where node 2^>nul') do (
  if not defined NODE_EXE (
    "%%i" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)" >nul 2>&1 && set "NODE_EXE=%%i"
  )
)

rem --- 2) Node.js portable ya descargado ---
if not defined NODE_EXE if exist "%NODE_PORTABLE%" set "NODE_EXE=%NODE_PORTABLE%"

rem Restos de una descarga anterior
if exist "%NODE_PORTABLE%" if exist "%HERRAMIENTAS%\node.zip" del /q "%HERRAMIENTAS%\node.zip" >nul 2>&1

rem --- 3) Descargar Node.js portable (solo la primera vez) ---
if not defined NODE_EXE call :descargar_node || goto :fallo

rem Los programas que lanza la app necesitan encontrar node en el PATH
for %%d in ("%NODE_EXE%") do set "PATH=%%~dpd;%PATH%"

"%NODE_EXE%" "%~dp0scripts\iniciar.mjs" %*
if errorlevel 1 goto :fallo
exit /b 0

:descargar_node
echo.
echo Descargando Node.js %NODE_VERSION% - solo la primera vez, unos 30 MB...
if not exist "%HERRAMIENTAS%" mkdir "%HERRAMIENTAS%"
"%SystemRoot%\System32\curl.exe" -L --fail --progress-bar -o "%HERRAMIENTAS%\node.zip" "https://nodejs.org/dist/%NODE_VERSION%/node-%NODE_VERSION%-win-x64.zip"
if errorlevel 1 (
  echo No se pudo descargar Node.js. Revisa tu conexion a internet.
  exit /b 1
)
set "HASH="
rem (sin comillas en las rutas de Windows: dentro de for /f, cmd quitaria las primeras comillas)
for /f "delims=" %%h in ('%SystemRoot%\System32\certutil.exe -hashfile "%HERRAMIENTAS%\node.zip" SHA256 ^| %SystemRoot%\System32\findstr.exe /v ":"') do set "HASH=%%h"
set "HASH=%HASH: =%"
if /i not "%HASH%"=="%NODE_SHA256%" (
  echo La descarga de Node.js no coincide con la huella oficial. Se borro por seguridad.
  del "%HERRAMIENTAS%\node.zip"
  exit /b 1
)
"%SystemRoot%\System32\tar.exe" -xf "%HERRAMIENTAS%\node.zip" -C "%HERRAMIENTAS%"
if errorlevel 1 (
  echo No se pudo descomprimir Node.js.
  exit /b 1
)
rem Si el antivirus todavia revisa el zip, se borrara en la proxima ejecucion
del /q "%HERRAMIENTAS%\node.zip" >nul 2>&1
set "NODE_EXE=%NODE_PORTABLE%"
echo Node.js listo.
exit /b 0

:fallo
echo.
echo Algo salio mal. Lee el mensaje de arriba o envia una captura de esta ventana.
pause
exit /b 1
