@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:4173
  py -m http.server 4173
  exit /b
)

where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:4173
  python -m http.server 4173
  exit /b
)

start "" "%~dp0index.html"
