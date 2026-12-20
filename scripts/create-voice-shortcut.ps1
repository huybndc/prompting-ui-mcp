# Creates "Prompting Voice.lnk" on the Windows Desktop with hotkey Ctrl+Alt+V.
# Opens http://localhost:3000/voice in a small Edge app window. Touches nothing else.
# Run from PowerShell:  powershell -ExecutionPolicy Bypass -File .\create-voice-shortcut.ps1
param(
  [string]$Url = "http://localhost:3000/voice",
  [string]$Hotkey = "CTRL+ALT+V"
)
$edge = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw "msedge.exe not found" }

$desktop = [Environment]::GetFolderPath("Desktop")
$lnk = Join-Path $desktop "Prompting Voice.lnk"
$sh = New-Object -ComObject WScript.Shell
$s = $sh.CreateShortcut($lnk)
$s.TargetPath = $edge
$s.Arguments = "--app=$Url --window-size=420,640 --user-data-dir=`"$env:LOCALAPPDATA\PromptingVoice`""
$s.Hotkey = $Hotkey
$s.WindowStyle = 1
$s.Description = "Prompting voice assistant"
$s.Save()
Write-Host "Created $lnk (hotkey $Hotkey)"
