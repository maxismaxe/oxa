const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ayar', { oku: () => ipcRenderer.invoke('ayar-oku'), yaz: a => ipcRenderer.invoke('ayar-yaz', a), surum: () => ipcRenderer.invoke('surum') });
