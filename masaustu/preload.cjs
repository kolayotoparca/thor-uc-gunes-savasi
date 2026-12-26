const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('masa', { cik: () => ipcRenderer.send('cik') });
