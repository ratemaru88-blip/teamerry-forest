@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; try { $testHealth=Invoke-RestMethod -Uri 'http://127.0.0.1:18945/api/health' -TimeoutSec 5; if($testHealth.environment -ne 'phase4-isolated-test'){throw 'Unexpected server'}; $testAdminKey=(Get-Content -LiteralPath '.private/admin-key.txt' -Raw).Trim(); if(-not $testAdminKey){throw 'Missing TEST admin key'}; Start-Process ('http://127.0.0.1:18945/admin#key='+$testAdminKey) } catch { Write-Host 'Could not open TEST admin. Run Start-Test.cmd first, then try again.'; exit 1 }"
if errorlevel 1 pause
