#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'
$testRuleName = 'TeaMerryGuestbookPhase4-LAN18945-01a293c2'
$testRule = Get-NetFirewallRule -Name $testRuleName -ErrorAction SilentlyContinue
if ($testRule) {
    if ($testRule.DisplayName -ne 'TeaMerry Guestbook PHASE4 temporary LAN TEST 18945') { throw 'Unexpected rule: do not change.' }
    Remove-NetFirewallRule -Name $testRuleName
    Write-Host 'Removed only the dedicated TeaMerry PHASE4 test rule.'
} else { Write-Host 'The TEST rule does not exist. No changes made.' }
Read-Host 'Press Enter to close'
