!include "nsDialogs.nsh"
!include "LogicLib.nsh"

!ifndef BUILD_UNINSTALLER
!include "MUI2.nsh"

Var GtaSaDirPage
Var GtaSaDirText
Var GtaSaDirBrowseButton
Var GtaSaDirValue
Var DesktopShortcutCheckbox
Var DesktopShortcutChoice
Var FoundAppExeName

Var AlreadyInstalled
Var ExistingInstallDir
Var ExistingVersion
Var InstallAction ; "install", "update", or "reinstall"

Var ExistingInstallPage
Var RadioUpdate
Var RadioReinstall
Var RadioUninstall
Var StatusLabel

# Redefine isUpdated so electron-builder honors our dynamic selection (update vs reinstall)
!undef isUpdated
!define isUpdated '$InstallAction == "update"'

# Detect existing installation in .onInit.
!macro customInit
  StrCpy $AlreadyInstalled "0"
  StrCpy $ExistingInstallDir ""
  StrCpy $ExistingVersion ""
  StrCpy $InstallAction "install"

  ReadRegStr $0 HKLM "${INSTALL_REGISTRY_KEY}" "InstallLocation"
  ${If} $0 != ""
    StrCpy $ExistingInstallDir $0
  ${Else}
    ReadRegStr $0 HKCU "${INSTALL_REGISTRY_KEY}" "InstallLocation"
    ${If} $0 != ""
      StrCpy $ExistingInstallDir $0
    ${EndIf}
  ${EndIf}

  ReadRegStr $1 HKLM "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
  ${If} $1 != ""
    StrCpy $ExistingVersion $1
  ${Else}
    ReadRegStr $1 HKCU "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
    ${If} $1 != ""
      StrCpy $ExistingVersion $1
    ${EndIf}
  ${EndIf}

  ${If} $ExistingInstallDir != ""
    ${If} ${FileExists} "$ExistingInstallDir\${APP_EXECUTABLE_FILENAME}"
    ${OrIf} ${FileExists} "$ExistingInstallDir\${UNINSTALL_FILENAME}"
      StrCpy $AlreadyInstalled "1"
    ${EndIf}
  ${EndIf}

  ${If} $AlreadyInstalled == "0"
    ${If} ${FileExists} "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
      StrCpy $AlreadyInstalled "1"
      StrCpy $ExistingInstallDir "$INSTDIR"
    ${EndIf}
  ${EndIf}

  ${If} $AlreadyInstalled == "1"
    ${If} $ExistingVersion == ""
      StrCpy $ExistingVersion "Lama"
    ${EndIf}
    StrCpy $InstallAction "update"
  ${EndIf}

  # Honor --updated when launched from the background auto-updater.
  ${StdUtils.TestParameter} $R9 "updated"
  ${If} $R9 == "true"
    StrCpy $InstallAction "update"
  ${EndIf}
!macroend

# Existing installation action page (Update / Reinstall / Uninstall).
Function ExistingInstallPageCreate
  ${If} $AlreadyInstalled != "1"
    Abort # Skip this page entirely for fresh installations
  ${EndIf}

  !insertmacro MUI_HEADER_TEXT "Deteksi Instalasi" "SA:MP World sudah terpasang di komputer ini"

  nsDialogs::Create 1018
  Pop $ExistingInstallPage
  ${If} $ExistingInstallPage == error
    Abort
  ${EndIf}

  ${NSD_CreateLabel} 0 0 100% 28u "SA:MP World (versi $ExistingVersion) terdeteksi di:$\r$\n$ExistingInstallDir$\r$\n$\r$\nSilakan pilih tindakan yang ingin Anda lakukan:"
  Pop $StatusLabel

  ${NSD_CreateRadioButton} 10u 34u 95% 12u "Perbarui / Update ke versi terbaru (v${VERSION}) [Rekomendasi]"
  Pop $RadioUpdate
  ${NSD_SetState} $RadioUpdate ${BST_CHECKED}

  ${NSD_CreateLabel} 22u 48u 90% 16u "Memperbarui file launcher ke versi terbaru. Folder GTA San Andreas dan data akun Anda tetap aman."
  Pop $0

  ${NSD_CreateRadioButton} 10u 68u 95% 12u "Pasang Ulang / Reinstall Bersih"
  Pop $RadioReinstall

  ${NSD_CreateLabel} 22u 82u 90% 16u "Memasang ulang seluruh komponen dari awal. Anda dapat memilih kembali folder instalasi dan konfigurasi GTA San Andreas."
  Pop $0

  ${NSD_CreateRadioButton} 10u 102u 95% 12u "Copot Pemasangan / Uninstall"
  Pop $RadioUninstall

  ${NSD_CreateLabel} 22u 116u 90% 14u "Membuka wizard uninstaller untuk menghapus SA:MP World dari komputer Anda."
  Pop $0

  nsDialogs::Show
FunctionEnd

Function ExistingInstallPageLeave
  ${NSD_GetState} $RadioUninstall $0
  ${If} $0 == ${BST_CHECKED}
    MessageBox MB_ICONQUESTION|MB_YESNO "Apakah Anda yakin ingin menghapus (uninstall) SA:MP World dari komputer ini?" IDYES do_uninstall IDNO cancel_uninstall

    cancel_uninstall:
      Abort

    do_uninstall:
      ReadRegStr $1 HKLM "${UNINSTALL_REGISTRY_KEY}" "UninstallString"
      ${If} $1 == ""
        ReadRegStr $1 HKCU "${UNINSTALL_REGISTRY_KEY}" "UninstallString"
      ${EndIf}

      ${If} $1 != ""
        Exec "$1"
        Quit
      ${Else}
        ${If} ${FileExists} "$ExistingInstallDir\${UNINSTALL_FILENAME}"
          Exec '"$ExistingInstallDir\${UNINSTALL_FILENAME}"'
          Quit
        ${Else}
          MessageBox MB_ICONSTOP|MB_OK "Uninstaller tidak ditemukan di folder $ExistingInstallDir"
          Abort
        ${EndIf}
      ${EndIf}
  ${EndIf}

  ${NSD_GetState} $RadioReinstall $0
  ${If} $0 == ${BST_CHECKED}
    StrCpy $InstallAction "reinstall"
  ${Else}
    StrCpy $InstallAction "update"
    StrCpy $INSTDIR "$ExistingInstallDir"
  ${EndIf}
FunctionEnd

# GTA San Andreas directory configuration page.
Function GtaSaDirPageCreate
  ${If} $InstallAction == "update"
    Abort # Skip GTA SA folder configuration during update (preserved in launcher config)
  ${EndIf}

  !insertmacro MUI_HEADER_TEXT "Folder GTA San Andreas" "Pilih lokasi folder game GTA San Andreas Anda"

  nsDialogs::Create 1018
  Pop $GtaSaDirPage
  ${If} $GtaSaDirPage == error
    Abort
  ${EndIf}

  ${NSD_CreateLabel} 0 0 100% 24u "Pilih folder instalasi GTA San Andreas (folder yang berisi gta_sa.exe). Ini bisa diubah lagi nanti lewat menu Setting di dalam launcher."
  Pop $0

  ${If} $GtaSaDirValue == ""
    ${If} ${FileExists} "$APPDATA\SAMP World\pending-gtasa-path.txt"
      FileOpen $0 "$APPDATA\SAMP World\pending-gtasa-path.txt" r
      FileRead $0 $1
      FileClose $0
      ${If} ${FileExists} "$1\gta_sa.exe"
        StrCpy $GtaSaDirValue "$1"
      ${EndIf}
    ${EndIf}

    ${If} $GtaSaDirValue == ""
      ${If} ${FileExists} "C:\Program Files (x86)\Rockstar Games\GTA San Andreas\gta_sa.exe"
        StrCpy $GtaSaDirValue "C:\Program Files (x86)\Rockstar Games\GTA San Andreas"
      ${ElseIf} ${FileExists} "C:\Program Files\Rockstar Games\GTA San Andreas\gta_sa.exe"
        StrCpy $GtaSaDirValue "C:\Program Files\Rockstar Games\GTA San Andreas"
      ${ElseIf} ${FileExists} "D:\GTA San Andreas\gta_sa.exe"
        StrCpy $GtaSaDirValue "D:\GTA San Andreas"
      ${ElseIf} ${FileExists} "C:\Games\GTA San Andreas\gta_sa.exe"
        StrCpy $GtaSaDirValue "C:\Games\GTA San Andreas"
      ${EndIf}
    ${EndIf}
  ${EndIf}

  ${NSD_CreateText} 0 30u 70% 12u "$GtaSaDirValue"
  Pop $GtaSaDirText

  ${NSD_CreateButton} 73% 29u 27% 14u "Browse..."
  Pop $GtaSaDirBrowseButton
  ${NSD_OnClick} $GtaSaDirBrowseButton GtaSaDirBrowseOnClick

  ${NSD_CreateCheckbox} 0 55u 100% 12u "Buat shortcut SAMP World di Desktop"
  Pop $DesktopShortcutCheckbox
  ${NSD_SetState} $DesktopShortcutCheckbox ${BST_CHECKED}

  nsDialogs::Show
FunctionEnd

Function GtaSaDirBrowseOnClick
  nsDialogs::SelectFolderDialog "Pilih folder instalasi GTA San Andreas" ""
  Pop $0
  ${If} $0 != error
    ${NSD_SetText} $GtaSaDirText "$0"
  ${EndIf}
FunctionEnd

Function GtaSaDirPageLeave
  ${NSD_GetText} $GtaSaDirText $GtaSaDirValue
  ${NSD_GetState} $DesktopShortcutCheckbox $DesktopShortcutChoice

  ${If} $GtaSaDirValue == ""
    MessageBox MB_ICONEXCLAMATION|MB_OK "Folder GTA San Andreas belum dipilih. Kamu tetap bisa mengaturnya nanti lewat menu Setting di launcher."
    Return
  ${EndIf}

  IfFileExists "$GtaSaDirValue\gta_sa.exe" gtasa_found gtasa_not_found

  gtasa_not_found:
    MessageBox MB_ICONEXCLAMATION|MB_YESNO "gta_sa.exe tidak ditemukan di folder itu. Tetap lanjutkan tanpa mengatur directory sekarang?" IDYES gtasa_skip IDNO gtasa_retry
    gtasa_retry:
      Abort
    gtasa_skip:
      StrCpy $GtaSaDirValue ""
    Return

  gtasa_found:
    Return
FunctionEnd

!macro customWelcomePage
  !insertMacro MUI_PAGE_WELCOME
  Page custom ExistingInstallPageCreate ExistingInstallPageLeave
  Page custom GtaSaDirPageCreate GtaSaDirPageLeave
!macroend

!macro FindAppExeOnce
  ${If} $FoundAppExeName == ""
    FindFirst $9 $FoundAppExeName "$INSTDIR\*.exe"
    FindClose $9
  ${EndIf}
!macroend

!macro customInstall
  !insertmacro FindAppExeOnce

  ${If} $GtaSaDirValue != ""
    # Grant Modify access to Users so the launcher does not prompt for UAC on connect.
    StrCpy $1 $GtaSaDirValue "" -1
    ${If} $1 != "\"
    ${AndIf} ${FileExists} "$GtaSaDirValue\gta_sa.exe"
      DetailPrint "Menyiapkan izin folder GTA San Andreas..."
      nsExec::Exec '"$SYSDIR\icacls.exe" "$GtaSaDirValue" /grant *S-1-5-32-545:(OI)(CI)M /T /C /Q'
      Pop $0
    ${EndIf}

    # perMachine maps $APPDATA to ProgramData, while the launcher reads the user's AppData.
    SetShellVarContext current
    CreateDirectory "$APPDATA\SAMP World"

    FileOpen $0 "$APPDATA\SAMP World\pending-gtasa-path.txt" w
    FileWrite $0 "$GtaSaDirValue"
    FileClose $0

    ${If} $installMode == "all"
      SetShellVarContext all
    ${EndIf}

    ${If} $FoundAppExeName != ""
      CreateShortCut "$GtaSaDirValue\Buka SAMP World.lnk" "$INSTDIR\$FoundAppExeName" "" "$INSTDIR\$FoundAppExeName" 0
    ${EndIf}
  ${EndIf}

  ${If} $DesktopShortcutChoice == ${BST_CHECKED}
  ${OrIf} $InstallAction == "update"
    ${If} $FoundAppExeName != ""
      CreateShortCut "$DESKTOP\SAMP World.lnk" "$INSTDIR\$FoundAppExeName" "" "$INSTDIR\$FoundAppExeName" 0
    ${EndIf}
  ${EndIf}
!macroend

!endif # BUILD_UNINSTALLER
