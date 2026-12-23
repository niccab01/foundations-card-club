// Exposes a small, safe API to the game page as window.fcc.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('fcc', {
  native: true,
  loadSave: () => ipcRenderer.sendSync('save:load'),
  writeSave: (text) => ipcRenderer.sendSync('save:write', text),
  listArt: (rel) => ipcRenderer.sendSync('art:list', rel),
  writeArt: (rel, bytes) => ipcRenderer.invoke('art:write', rel, bytes),
  loadFlavor: () => ipcRenderer.sendSync('flavor:load'),
  fetchFlavor: (cards) => ipcRenderer.invoke('flavor:fetch', cards),
  fetchArt: (card) => ipcRenderer.invoke('art:fetch', card),
  artBase: 'fcc://game/art',
});
