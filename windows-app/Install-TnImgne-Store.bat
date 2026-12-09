@echo off
setlocal
set "APP_NAME=Tn.Imgne Store"
set "APP_URL=https://tnimgne.vercel.app/"
set "SCRIPT_DIR=%~dp0"
set "ICON_SRC=%SCRIPT_DIR%store-icon.ico"
set "ICON_DST=%LOCALAPPDATA%\TnImgne\store-icon.ico"

if not exist "%LOCALAPPDATA%\TnImgne" mkdir "%LOCALAPPDATA%\TnImgne"
if exist "%ICON_SRC%" copy /Y "%ICON_SRC%" "%ICON_DST%" >nul

set "EDGE_EXE="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "EDGE_EXE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE_EXE if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "EDGE_EXE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"

if not defined EDGE_EXE (
  echo Microsoft Edge tidak ditemukan. Buka %APP_URL% di Chrome/Edge lalu klik Install App.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$targets = @([Environment]::GetFolderPath('Desktop'), ([Environment]::GetFolderPath('StartMenu') + '\Programs'));" ^
  "foreach ($dir in $targets) {" ^
  "  $lnk = $ws.CreateShortcut((Join-Path $dir '%APP_NAME%.lnk'));" ^
  "  $lnk.TargetPath = '%EDGE_EXE%';" ^
  "  $lnk.Arguments = '--app=%APP_URL%';" ^
  "  if (Test-Path '%ICON_DST%') { $lnk.IconLocation = '%ICON_DST%,0'; }" ^
  "  $lnk.Description = 'Tn.Imgne Goods Division Store';" ^
  "  $lnk.Save();" ^
  "}"

echo Shortcut "%APP_NAME%" berhasil dibuat di Desktop dan Start Menu.
pause
