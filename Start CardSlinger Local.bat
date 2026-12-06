@echo off
setlocal
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  where py >nul 2>nul
  if errorlevel 1 (
    echo Install Python 3.11 from https://www.python.org/downloads/ and try again.
    pause
    exit /b 1
  )
  py -3.11 -m venv .venv
  if errorlevel 1 (
    echo Python 3.11 is required by this launcher. Install it from python.org, or follow README for another supported Python version.
    pause
    exit /b 1
  )
)
if not exist ".venv\.cardcorpus-installed" (
  where git >nul 2>nul
  if errorlevel 1 (
    echo Install Git from https://git-scm.com/download/win and try again.
    pause
    exit /b 1
  )
  .venv\Scripts\python.exe -m pip install --upgrade pip
  if errorlevel 1 goto failed
  .venv\Scripts\python.exe -m pip install "cardcorpus-scanner @ git+https://github.com/cardcorpus/pokemon-card-scanner"
  if errorlevel 1 goto failed
  echo installed> .venv\.cardcorpus-installed
)
.venv\Scripts\python.exe -X utf8 local_server.py
pause
exit /b
:failed
echo Setup failed. Check the messages above and try again.
pause
exit /b 1
