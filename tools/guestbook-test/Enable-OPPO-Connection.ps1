#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'
$testRuleName = 'TeaMerryGuestbookPhase4-LAN18945-01a293c2'
$testNode = (Get-Item -LiteralPath 'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1218-836-0_26.1218.836.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe').FullName
if (Get-NetFirewallRule -Name $testRuleName -ErrorAction SilentlyContinue) {
    Write-Host 'The dedicated TEST rule already exists. No changes made.'
} else {
    New-NetFirewallRule -Name $testRuleName -DisplayName 'TeaMerry Guestbook PHASE4 temporary LAN TEST 18945' -Direction Inbound -Action Allow -Enabled True -Profile Public,Private -Protocol TCP -LocalPort 18945 -LocalAddress 192.168.11.5 -RemoteAddress 192.168.11.0/24 -InterfaceAlias 'Wi-Fi 2' -Program $testNode | Out-Null
    Write-Host 'Created one TEST-only rule. Existing rules are unchanged.'
}
Write-Host 'Phone: http://192.168.11.5:18945/'
Read-Host 'Press Enter to close'
