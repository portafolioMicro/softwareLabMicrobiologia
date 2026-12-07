@echo off
title Sistema Laboratorio de Microbiologia
cd /d "%~dp0"
echo Iniciando el sistema. No cierres las dos ventanas que se abren.
start "Backend - Laboratorio" /min cmd /k "cd /d %~dp0backend && npm run start:prod"
timeout /t 8 /nobreak >nul
start "Frontend - Laboratorio" /min cmd /k "cd /d %~dp0frontend && npm start"
timeout /t 8 /nobreak >nul
start http://localhost:3000