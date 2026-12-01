Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
cmd = "powershell.exe -STA -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File """ & dir & "\sincronizar_pcs.ps1"" -Silent"
CreateObject("WScript.Shell").Run cmd, 0, False
