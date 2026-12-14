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

$env:BOARD_TS=Join-Path $env:ProgramFiles 'Tailscale\tailscale.exe'
if(!(Test-Path -LiteralPath $env:BOARD_TS)){throw '请先安装 Windows 版 Tailscale。'}
$status= & $env:BOARD_TS status --json | ConvertFrom-Json
if($status.BackendState -ne 'Running'){
 Write-Host '请在浏览器登录 Tailscale，并让 iPad 加入同一私人网络。'
 & $env:BOARD_TS up
 if($LASTEXITCODE -ne 0){throw '请在 Tailscale 托盘菜单登录并连接后重试。'}
}
$forwarding= & $env:BOARD_TS serve status --json
if($LASTEXITCODE -ne 0 -or ($forwarding -match '"28764"\s*:')){throw '请检查 Tailscale 转发状态或关闭已运行的 iPad 版。'}
Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public class BoardPower { [DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint flags); }'
$server=Start-Process -FilePath $node -ArgumentList 'server.mjs' -WorkingDirectory $PSScriptRoot -NoNewWindow -PassThru
try{
 [void][BoardPower]::SetThreadExecutionState(2147483649)
 for($i=0;$i -lt 50;$i++){
  Start-Sleep -Milliseconds 500
  if($server.HasExited){throw 'iPad 版未能启动，请检查上面的提示。'}
  try{$page=Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:28765/' -TimeoutSec 1;break}catch{}
 }
 if(!$page){throw '无法打开配对页。'}
 Start-Process 'http://127.0.0.1:28765/'
 $server.WaitForExit()
}finally{
 [void][BoardPower]::SetThreadExecutionState(2147483648)
 if(!$server.HasExited){$server.Kill()}
}
