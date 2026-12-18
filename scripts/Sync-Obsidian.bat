@echo off
setlocal
title Portfolio - Obsidian Sync
echo =========================================================
echo  PIERGAMES ^& PIER'S LIBRARY // OBSIDIAN VAULT SYNC
echo =========================================================
echo  [1] Export Portfolio creations -^> Obsidian
echo  [2] Publish Obsidian notes -^> Portfolio JSON
echo  [3] Export Antigravity chat logs -^> Obsidian
echo  [4] Import clipboard chat (Gemini/ChatGPT/Claude) -^> Obsidian
echo  [5] Full sync (Export chats + Publish Obsidian -^> Portfolio)
echo.
set /p CHOICE="Choose action [1-5]: "

if "%CHOICE%"=="1" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Sync-PortfolioToObsidian.ps1"
) else if "%CHOICE%"=="2" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publish-ObsidianToPortfolio.ps1"
) else if "%CHOICE%"=="3" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Export-ChatLogsToObsidian.ps1"
) else if "%CHOICE%"=="4" (
  set /p CHATTITLE="Chat title: "
  set /p CHATTOOL="Tool (Gemini / ChatGPT / Claude): "
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Export-ChatLogsToObsidian.ps1" -FromClipboard -Title "%CHATTITLE%" -Strumento "%CHATTOOL%"
) else if "%CHOICE%"=="5" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Export-ChatLogsToObsidian.ps1"
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publish-ObsidianToPortfolio.ps1"
) else (
  echo Invalid choice.
)
pause
