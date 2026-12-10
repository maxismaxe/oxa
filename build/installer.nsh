!macro customInstall
  nsExec::Exec 'netsh advfirewall firewall add rule name="OXA" dir=in action=allow protocol=TCP localport=3000'
!macroend
!macro customUnInstall
  nsExec::Exec 'netsh advfirewall firewall delete rule name="OXA"'
!macroend
