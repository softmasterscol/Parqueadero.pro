; Script de instalación personalizado para NSIS
; Softmasters Parking Pro

!macro customInstall
  ; Crear carpeta de datos de usuario
  CreateDirectory "$APPDATA\SoftmastersParkingPro"
  CreateDirectory "$APPDATA\SoftmastersParkingPro\backups"
  
  ; Mensaje de bienvenida
  MessageBox MB_OK "Softmasters Parking Pro se ha instalado correctamente.$\n$\nLa base de datos se creará automáticamente en el primer inicio."
!macroend

!macro customUnInstall
  ; Preguntar si desea conservar los datos
  MessageBox MB_YESNO "¿Desea conservar la base de datos y los backups?" IDYES KeepData
    RMDir /r "$APPDATA\SoftmastersParkingPro"
  KeepData:
!macroend
