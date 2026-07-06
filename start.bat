@echo off
chcp 65001 >nul
title UMBRAL — Launcher
echo Iniciando UMBRAL...
powershell -ExecutionPolicy Bypass -File "%~dp0start.ps1"
