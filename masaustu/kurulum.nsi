; Kurulum dosyası. npm run exe: KAYNAK electron-builder'ın win-unpacked klasörü, CIKTI exe, SURUM x.y.z
Unicode true
!ifndef SURUM
  !define SURUM "2.0.1"
!endif
!include "MUI2.nsh"
!include "x64.nsh"
!define AD "Thor - Fractured Reality"
; oyunun önceki adı: eski kısayollar kaldırılır, kurulum klasörü ve kayıt anahtarı aynı kalır ki eski sürümün üzerine kurulsun
!define ESKIAD "Thor - Üç Güneş Savaşı"
!define EXE "Thor Uc Gunes Savasi.exe"
!define KAYIT "Software\Microsoft\Windows\CurrentVersion\Uninstall\ThorUcGunesSavasi"
Name "${AD}"
OutFile "${CIKTI}"
InstallDir "$LOCALAPPDATA\Programs\Thor Uc Gunes Savasi"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
BrandingText "${AD}"
VIProductVersion "${SURUM}.0"
VIAddVersionKey "ProductName" "${AD}"
VIAddVersionKey "FileDescription" "${AD} kurulumu"
VIAddVersionKey "FileVersion" "${SURUM}"
VIAddVersionKey "LegalCopyright" " "
!define MUI_ICON "simge.ico"
!define MUI_UNICON "simge.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Oyunu şimdi başlat"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"
Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Oyun 64 bit Windows 10 ya da 11 ister."
    Abort
  ${EndIf}
FunctionEnd
Section
  SetOutPath "$INSTDIR"
  ClearErrors
  Delete "$INSTDIR\${EXE}"
  ${If} ${Errors}
    MessageBox MB_ICONEXCLAMATION "Oyun açık görünüyor. Kapatıp kurulumu yeniden başlat."
    Abort
  ${EndIf}
  File /r "${KAYNAK}\*.*"
  WriteUninstaller "$INSTDIR\Kaldir.exe"
  Delete "$DESKTOP\${ESKIAD}.lnk"
  Delete "$SMPROGRAMS\${ESKIAD}.lnk"
  CreateShortCut "$DESKTOP\${AD}.lnk" "$INSTDIR\${EXE}"
  CreateShortCut "$SMPROGRAMS\${AD}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KAYIT}" "DisplayName" "${AD}"
  WriteRegStr HKCU "${KAYIT}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KAYIT}" "DisplayVersion" "${SURUM}"
  WriteRegStr HKCU "${KAYIT}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
  WriteRegDWORD HKCU "${KAYIT}" "NoModify" 1
  WriteRegDWORD HKCU "${KAYIT}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\${AD}.lnk"
  Delete "$SMPROGRAMS\${AD}.lnk"
  DeleteRegKey HKCU "${KAYIT}"
  RMDir /r "$INSTDIR\locales"
  RMDir /r "$INSTDIR\resources"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\*.json"
  Delete "$INSTDIR\LICENSE.electron.txt"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\Kaldir.exe"
  RMDir "$INSTDIR"
SectionEnd
