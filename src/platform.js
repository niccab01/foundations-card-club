// Platform layer: the Electron exe provides window.fcc (see electron/preload.js).
// The test build used by the automated checks runs in plain Chrome, where saves fall back
// to localStorage and card art stays as placeholders.
const Platform = {
  native: !!(window.fcc && window.fcc.native),
  loadSave() {
    if (this.native) return window.fcc.loadSave();
    try { return localStorage.getItem('gbcsave'); } catch (e) { return null; }
  },
  writeSave(text) {
    if (this.native) return window.fcc.writeSave(text);
    try { localStorage.setItem('gbcsave', text); return true; } catch (e) { return false; }
  },
  artBase: window.fcc ? window.fcc.artBase : null,
  listArt(rel) { return this.native ? window.fcc.listArt(rel) : []; },
  writeArt(rel, bytes) { return this.native ? window.fcc.writeArt(rel, bytes) : Promise.resolve(false); },
  fetchArt(card) { return this.native ? window.fcc.fetchArt(card) : Promise.reject(new Error('no downloads in the test build')); },
};
