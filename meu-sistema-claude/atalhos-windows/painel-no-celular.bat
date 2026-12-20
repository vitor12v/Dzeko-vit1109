@echo off
chcp 65001 >nul
cd /d "%~dp0.."
where py >nul 2>nul
if %errorlevel%==0 (py sistema.py painel --celular) else (python sistema.py painel --celular)
pause
