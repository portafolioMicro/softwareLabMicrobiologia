@echo off
setlocal
set PGBIN=C:\Program Files\PostgreSQL\17\bin
set BD=laboratorio_microbiologia
set USUARIO=postgres
set CARPETA=%~dp0respaldos
rem Opcional: carpeta de una memoria USB o disco externo para guardar una segunda copia (ej. E:\respaldos_lab)
set COPIA_EXTRA=

if not exist "%CARPETA%" mkdir "%CARPETA%"
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm"') do set FECHA=%%i

"%PGBIN%\pg_dump.exe" -h localhost -U %USUARIO% -F c -f "%CARPETA%\lab_%FECHA%.backup" %BD%
if errorlevel 1 (
  echo %FECHA% ERROR en el respaldo >> "%CARPETA%\errores.txt"
  exit /b 1
)

if not "%COPIA_EXTRA%"=="" copy "%CARPETA%\lab_%FECHA%.backup" "%COPIA_EXTRA%" >nul

rem Borra los respaldos de mas de 30 dias
forfiles /p "%CARPETA%" /m lab_*.backup /d -30 /c "cmd /c del @path" 2>nul
echo Respaldo listo: lab_%FECHA%.backup