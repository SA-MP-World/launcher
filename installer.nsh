!include "nsDialogs.nsh"
!include "LogicLib.nsh"

!ifndef BUILD_UNINSTALLER
!include "MUI2.nsh"

Var GtaSaDirPage
Var GtaSaDirText
Var GtaSaDirBrowseButton
Var GtaSaDirValue
Var FoundAppExeName
Var FoundUninstExeName

# GTA San Andreas directory configuration page.
Function GtaSaDirPageCreate
  !insertmacro MUI_HEADER_TEXT "GTA San Andreas Folder" "Choose your game installation folder"

  nsDialogs::Create 1018
  Pop $GtaSaDirPage
  ${If} $GtaSaDirPage == error
    Abort
  ${EndIf}

  ${NSD_CreateLabel} 0 4u 100% 20u "Select the folder containing gta_sa.exe (you can change this later in Settings)."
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

  ${NSD_CreateText} 0 28u 70% 13u "$GtaSaDirValue"
  Pop $GtaSaDirText

  ${NSD_CreateButton} 73% 27u 27% 15u "Browse..."
  Pop $GtaSaDirBrowseButton
  ${NSD_OnClick} $GtaSaDirBrowseButton GtaSaDirBrowseOnClick

  nsDialogs::Show
FunctionEnd

Function GtaSaDirBrowseOnClick
  nsDialogs::SelectFolderDialog "Select GTA San Andreas folder" ""
  Pop $0
  ${If} $0 != error
    ${NSD_SetText} $GtaSaDirText "$0"
  ${EndIf}
FunctionEnd

Function GtaSaDirPageLeave
  ${NSD_GetText} $GtaSaDirText $GtaSaDirValue

  ${If} $GtaSaDirValue == ""
    MessageBox MB_ICONEXCLAMATION|MB_OK "No GTA SA folder selected. You can set it later in Settings."
    Return
  ${EndIf}

  IfFileExists "$GtaSaDirValue\gta_sa.exe" gtasa_found gtasa_not_found

  gtasa_not_found:
    MessageBox MB_ICONEXCLAMATION|MB_YESNO "gta_sa.exe was not found in this folder. Continue anyway?" IDYES gtasa_skip IDNO gtasa_retry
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
  Page custom GtaSaDirPageCreate GtaSaDirPageLeave
!macroend

!macro FindAppExeOnce
  ${If} $FoundAppExeName == ""
    ${If} ${FileExists} "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
      StrCpy $FoundAppExeName "${APP_EXECUTABLE_FILENAME}"
    ${Else}
      FindFirst $9 $FoundAppExeName "$INSTDIR\*.exe"
      FindClose $9
    ${EndIf}
  ${EndIf}
!macroend

Function EnsureGtaSaUninstallShortcut
  # Load saved GTA SA path if the directory page was skipped (e.g. during update).
  ${If} $GtaSaDirValue == ""
    SetShellVarContext current
    ${If} ${FileExists} "$APPDATA\SAMP World\pending-gtasa-path.txt"
      FileOpen $0 "$APPDATA\SAMP World\pending-gtasa-path.txt" r
      FileRead $0 $1
      FileClose $0
      ${If} ${FileExists} "$1\gta_sa.exe"
        StrCpy $GtaSaDirValue "$1"
      ${EndIf}
    ${EndIf}
    ${If} $installMode == "all"
      SetShellVarContext all
    ${EndIf}
  ${EndIf}

  ${If} $GtaSaDirValue != ""
    # Strip trailing backslash if present.
    StrCpy $2 $GtaSaDirValue "" -1
    ${If} $2 == "\"
      StrCpy $GtaSaDirValue $GtaSaDirValue -1
    ${EndIf}

    # Resolve the uninstaller dynamically so we do not depend on define order.
    StrCpy $FoundUninstExeName ""
    ${If} ${FileExists} "$INSTDIR\Uninstall ${PRODUCT_FILENAME}.exe"
      StrCpy $FoundUninstExeName "Uninstall ${PRODUCT_FILENAME}.exe"
    ${ElseIf} ${FileExists} "$INSTDIR\Uninstall SAMP World.exe"
      StrCpy $FoundUninstExeName "Uninstall SAMP World.exe"
    ${Else}
      FindFirst $8 $FoundUninstExeName "$INSTDIR\Uninstall*.exe"
      FindClose $8
    ${EndIf}

    Delete "$GtaSaDirValue\Uninstall SAMP World.lnk"
    ${If} $FoundUninstExeName != ""
    ${AndIf} ${FileExists} "$INSTDIR\$FoundUninstExeName"
      CreateShortCut "$GtaSaDirValue\Uninstall SA-MP World.lnk" "$INSTDIR\$FoundUninstExeName" "" "$INSTDIR\$FoundUninstExeName" 0
    ${EndIf}
  ${EndIf}
FunctionEnd

!macro customInstall
  !insertmacro FindAppExeOnce

  ${If} $GtaSaDirValue != ""
    # Grant Modify access to Users so the launcher does not prompt for UAC on connect.
    StrCpy $1 $GtaSaDirValue "" -1
    ${If} $1 != "\"
    ${AndIf} ${FileExists} "$GtaSaDirValue\gta_sa.exe"
      DetailPrint "Configuring GTA San Andreas folder permissions..."
      nsExec::Exec '"$SYSDIR\icacls.exe" "$GtaSaDirValue" /grant *S-1-5-32-545:(OI)(CI)M /T /C /Q'
      Pop $0
    ${EndIf}

    # Persist the GTA SA path in the registry so the uninstaller can clean up shortcuts
    # even after the launcher consumes and removes pending-gtasa-path.txt.
    WriteRegStr SHELL_CONTEXT "${INSTALL_REGISTRY_KEY}" "GtaSaDirectory" "$GtaSaDirValue"

    # perMachine maps $APPDATA to ProgramData, while the launcher reads the user's AppData.
    SetShellVarContext current
    CreateDirectory "$APPDATA\SAMP World"

    FileOpen $0 "$APPDATA\SAMP World\pending-gtasa-path.txt" w
    FileWrite $0 "$GtaSaDirValue"
    FileClose $0

    ${If} $installMode == "all"
      SetShellVarContext all
    ${EndIf}
  ${EndIf}

  # Always place the uninstaller shortcut inside the GTA SA folder, never on Desktop.
  Call EnsureGtaSaUninstallShortcut

  # Refresh an existing Desktop shortcut in place (migrating the legacy name).
  ${If} $FoundAppExeName != ""
    ${If} ${FileExists} "$DESKTOP\SAMP World.lnk"
      Delete "$DESKTOP\SAMP World.lnk"
      CreateShortCut "$DESKTOP\SA-MP World.lnk" "$INSTDIR\$FoundAppExeName" "" "$INSTDIR\$FoundAppExeName" 0
    ${ElseIf} ${FileExists} "$DESKTOP\SA-MP World.lnk"
      CreateShortCut "$DESKTOP\SA-MP World.lnk" "$INSTDIR\$FoundAppExeName" "" "$INSTDIR\$FoundAppExeName" 0
    ${EndIf}
  ${EndIf}
!macroend

Function CreateFinishShortcuts
  !insertmacro FindAppExeOnce

  ${If} $FoundAppExeName != ""
    Delete "$DESKTOP\SAMP World.lnk"
    CreateShortCut "$DESKTOP\SA-MP World.lnk" "$INSTDIR\$FoundAppExeName" "" "$INSTDIR\$FoundAppExeName" 0
  ${EndIf}

  Call EnsureGtaSaUninstallShortcut

  ${If} $GtaSaDirValue != ""
    Delete "$GtaSaDirValue\Buka SAMP World.lnk"
    Delete "$GtaSaDirValue\SAMP World.lnk"
    ${If} $FoundAppExeName != ""
      CreateShortCut "$GtaSaDirValue\SA-MP World.lnk" "$INSTDIR\$FoundAppExeName" "" "$INSTDIR\$FoundAppExeName" 0
    ${EndIf}
  ${EndIf}
FunctionEnd

!macro customFinishPage
  !ifndef HIDE_RUN_AFTER_FINISH
    Function StartApp
      ${if} ${isUpdated}
        StrCpy $1 "--updated"
      ${else}
        StrCpy $1 ""
      ${endif}
      ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
    FunctionEnd

    !define MUI_FINISHPAGE_RUN
    !define MUI_FINISHPAGE_RUN_TEXT "Run SA:MP World now"
    !define MUI_FINISHPAGE_RUN_FUNCTION "StartApp"
  !endif

  !define MUI_FINISHPAGE_SHOWREADME ""
  !define MUI_FINISHPAGE_SHOWREADME_TEXT "Create launcher shortcuts (Desktop & GTA SA folder)"
  !define MUI_FINISHPAGE_SHOWREADME_FUNCTION "CreateFinishShortcuts"

  !insertmacro MUI_PAGE_FINISH
!macroend

!endif # BUILD_UNINSTALLER

!ifdef BUILD_UNINSTALLER
Var UninstallGtaSaDir

!macro customUnInit
  # Read saved GTA SA path before electron-builder deletes INSTALL_REGISTRY_KEY.
  StrCpy $UninstallGtaSaDir ""
  ReadRegStr $UninstallGtaSaDir HKLM "${INSTALL_REGISTRY_KEY}" "GtaSaDirectory"
  ${If} $UninstallGtaSaDir == ""
    ReadRegStr $UninstallGtaSaDir HKCU "${INSTALL_REGISTRY_KEY}" "GtaSaDirectory"
  ${EndIf}
  ${If} $UninstallGtaSaDir == ""
    SetShellVarContext current
    ${If} ${FileExists} "$APPDATA\SAMP World\pending-gtasa-path.txt"
      FileOpen $0 "$APPDATA\SAMP World\pending-gtasa-path.txt" r
      FileRead $0 $UninstallGtaSaDir
      FileClose $0
    ${EndIf}
    ${If} $installMode == "all"
      SetShellVarContext all
    ${EndIf}
  ${EndIf}
!macroend

!macro customUnInstall
  ${If} $UninstallGtaSaDir != ""
    StrCpy $2 $UninstallGtaSaDir "" -1
    ${If} $2 == "\"
      StrCpy $UninstallGtaSaDir $UninstallGtaSaDir -1
    ${EndIf}
    Delete "$UninstallGtaSaDir\SA-MP World.lnk"
    Delete "$UninstallGtaSaDir\Uninstall SA-MP World.lnk"
    Delete "$UninstallGtaSaDir\Buka SAMP World.lnk"
    Delete "$UninstallGtaSaDir\SAMP World.lnk"
    Delete "$UninstallGtaSaDir\Uninstall SAMP World.lnk"
  ${EndIf}

  SetShellVarContext current
  Delete "$DESKTOP\SA-MP World.lnk"
  Delete "$DESKTOP\SAMP World.lnk"
  SetShellVarContext all
  Delete "$DESKTOP\SA-MP World.lnk"
  Delete "$DESKTOP\SAMP World.lnk"
  ${If} $installMode != "all"
    SetShellVarContext current
  ${EndIf}
!macroend
!endif # BUILD_UNINSTALLER
