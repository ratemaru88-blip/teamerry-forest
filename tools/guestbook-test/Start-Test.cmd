@echo off
cd /d "%~dp0"
echo TeaMerry Guestbook PHASE4 independent TEST
echo PC: http://127.0.0.1:18945/
echo OPPO: http://192.168.11.5:18945/
"C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1218-836-0_26.1218.836.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe" "%~dp0server.cjs"
pause
