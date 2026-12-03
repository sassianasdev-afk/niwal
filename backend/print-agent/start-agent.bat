@echo off
cd /d "%~dp0"
title Niwal Print Agent
node agent.mjs
echo.
echo L'agent d'impression s'est arrete.
pause >nul
