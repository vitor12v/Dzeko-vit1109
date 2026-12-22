@echo off
chcp 65001 >nul
cd /d "%~dp0.."
where py >nul 2>nul
if %errorlevel%==0 (py sistema.py briefing) else (python sistema.py briefing)
pause
