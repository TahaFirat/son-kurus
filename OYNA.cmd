@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python -B localhost_game.py --open
) else (
  py -3 -B localhost_game.py --open
)
if errorlevel 1 (
  echo Python 3 gerekli. ZIP dosyasini tamamen cikardiginizdan emin olun.
  pause
)
