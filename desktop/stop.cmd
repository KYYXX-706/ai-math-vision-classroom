@echo off
powershell.exe -NoProfile -Command "Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:28763/stop' -Headers @{'Origin'='http://127.0.0.1:28763';'X-Jianxing'='board-v4'}"
if errorlevel 1 pause
