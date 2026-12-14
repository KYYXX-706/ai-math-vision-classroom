$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$exe=Get-Command codex.exe -ErrorAction SilentlyContinue
if($exe){$env:BOARD_CODEX_EXE=$exe.Source}
else {
 $pkg=Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
 if(!$pkg){throw 'Please install Codex and sign in with ChatGPT.'}
 $env:BOARD_CODEX_EXE=Join-Path $pkg.InstallLocation 'app\resources\codex.exe'
}
if(!(Test-Path -LiteralPath $env:BOARD_CODEX_EXE)){throw 'Codex CLI missing.'}
$node=(Get-Command node.exe).Source
try {
 $existing=Invoke-RestMethod -Uri 'http://127.0.0.1:28763/health' -Headers @{'Origin'='http://127.0.0.1:28763';'X-Jianxing'='board-v4'} -TimeoutSec 2
 if($existing.board -eq 'jianxing4'){Start-Process 'http://127.0.0.1:28763/';exit 0}
} catch {}
$server=Start-Process -FilePath $node -ArgumentList 'server.mjs' -WorkingDirectory $PSScriptRoot -NoNewWindow -PassThru
try {
 for($i=0;$i -lt 45;$i++){
  Start-Sleep -Milliseconds 450
  if($server.HasExited){throw 'Port busy or startup failed. Check existing board window.'}
  try{$status=Invoke-RestMethod -Uri 'http://127.0.0.1:28763/health' -Headers @{'Origin'='http://127.0.0.1:28763';'X-Jianxing'='board-v4'} -TimeoutSec 1;break}catch{}
 }
 if($null -eq $status){throw 'Startup timeout.'}
 Start-Process 'http://127.0.0.1:28763/'
 $server.WaitForExit()
} finally {if(!$server.HasExited){$server.Kill()}}
