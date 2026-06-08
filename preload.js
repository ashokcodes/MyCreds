const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('credsAPI', {
  getCredentials: () => ipcRenderer.invoke('get-credentials'),
  getCredential: (id) => ipcRenderer.invoke('get-credential', id),
  saveCredential: (cred) => ipcRenderer.invoke('save-credential', cred),
  minimize: () => ipcRenderer.invoke('window-minimize'),
  maximize: () => ipcRenderer.invoke('window-maximize'),
  close: () => ipcRenderer.invoke('window-close')
})
