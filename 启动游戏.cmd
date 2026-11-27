@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist "node_modules" (
  echo 首次启动，正在安装依赖，请稍候...
  call npm.cmd install --prefer-offline --no-audit --no-fund
  if errorlevel 1 (
    echo 依赖安装失败，请检查网络后重新运行。
    pause
    exit /b 1
  )
)

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:5173/'"
echo 正在启动词途，浏览器会自动打开。
echo 如需停止，请关闭本窗口或按 Ctrl+C。
call npm.cmd run dev -- --host 127.0.0.1 --port 5173

pause
