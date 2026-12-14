param([switch]$NoBrowser,[switch]$Tailscale)
$ErrorActionPreference='Stop'
$TestHost='127.0.0.1'
if($Tailscale){
 $TailscaleExe=Join-Path $env:ProgramFiles 'Tailscale/tailscale.exe'
 $TestHost=(& $TailscaleExe ip -4 | Select-Object -First 1).Trim()
 if($LASTEXITCODE -ne 0 -or $TestHost -notmatch '^100\.\d+\.\d+\.\d+$'){throw 'Tailscale IPv4を取得できません'}
}
$TestPort=if($env:TEAMERRY_ENV_PORT){[int]$env:TEAMERRY_ENV_PORT}else{18943}
$TestBase='http://'+$TestHost+':'+$TestPort+'/'
try{$Running=(Invoke-WebRequest -Uri ($TestBase+'source.json') -TimeoutSec 2).StatusCode -eq 200}catch{$Running=$false}
if(!$Running){
 $env:TEAMERRY_ENV_HOST=$TestHost
 New-Item -ItemType Directory -Path (Join-Path $PSScriptRoot 'DOCUMENT') -Force | Out-Null
 $TaskProcess=Start-Process -FilePath (Get-Command node).Source -ArgumentList ('"{0}"' -f (Join-Path $PSScriptRoot 'server.cjs')) -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot 'DOCUMENT/server.log') -RedirectStandardError (Join-Path $PSScriptRoot 'DOCUMENT/server-error.log') -PassThru
 $TaskProcess.Id | Set-Content (Join-Path $PSScriptRoot 'DOCUMENT/server.pid')
}
Write-Host ('TEST: '+$TestBase+'?environmentAdmin=1')
if(!$NoBrowser){Start-Process ($TestBase+'?environmentAdmin=1')}
