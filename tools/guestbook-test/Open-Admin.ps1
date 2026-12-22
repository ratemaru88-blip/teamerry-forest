$ErrorActionPreference = 'Stop'
$testAdminKey = (Get-Content -LiteralPath (Join-Path $PSScriptRoot '.private/admin-key.txt') -Raw).Trim()
Start-Process ('http://127.0.0.1:18945/admin#key=' + $testAdminKey)
